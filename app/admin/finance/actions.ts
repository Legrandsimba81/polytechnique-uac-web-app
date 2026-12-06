"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { getActiveYear, nextAcademicYearLabel } from "@/lib/academic-year";
import type { AppRole } from "@/lib/auth-guard";

const ADMIN_ROLES: AppRole[] = ["FINANCE", "ADMIN", "SUPER_ADMIN"];
const SUPER_ADMIN_ONLY: any = ["SUPER_ADMIN"];

// ═══════════════════ ANNÉE ACADÉMIQUE ═══════════════════

export async function closeAcademicYear(formData: FormData) {
  await requireRole(SUPER_ADMIN_ONLY);

  const confirmLabel = String(formData.get("confirmLabel") || "").trim();

  const currentYear = await prisma.academicYear.findFirst({
    where: { status: "ACTIVE" },
    include: { months: true },
  });

  if (!currentYear) {
    throw new Error("Aucune année académique active à clôturer.");
  }

  if (confirmLabel !== currentYear.label) {
    throw new Error(
      `Confirmation invalide. Tapez exactement "${currentYear.label}" pour confirmer.`
    );
  }

  const openMonth = currentYear.months.find((m) => m.status === "OPEN");
  if (openMonth) {
    throw new Error(
      `Le mois "${openMonth.label}" est encore ouvert. Clôturez-le avant de clôturer l'année.`
    );
  }

  const nextLabel = nextAcademicYearLabel(currentYear.label);

  const exists = await prisma.academicYear.findUnique({
    where: { label: nextLabel },
  });
  if (exists) {
    throw new Error(
      `Une année académique "${nextLabel}" existe déjà. Vérifiez les données.`
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.academicYear.update({
      where: { id: currentYear.id },
      data: { status: "CLOSED", closedAt: new Date() },
    });

    await tx.academicYear.create({
      data: { label: nextLabel, status: "ACTIVE" },
    });
  });

  revalidatePath("/admin/finance");
  revalidatePath("/admin/finance/months");
  revalidatePath("/admin/finance/contributions");
  revalidatePath("/admin/finance/depenses");
  revalidatePath("/admin/finance/archives");
  revalidatePath("/finance");
  redirect("/admin/finance");
}

// ═══════════════════ MOIS ═══════════════════

export async function openNextMonth() {
  await requireRole(ADMIN_ROLES);

  const activeYear = await getActiveYear();

  const open = await prisma.month.findFirst({
    where: { academicYearId: activeYear.id, status: "OPEN" },
  });
  if (open) throw new Error("Un mois est déjà ouvert dans l'année en cours.");

  const last = await prisma.month.findFirst({
    where: { academicYearId: activeYear.id },
    orderBy: [{ year: "desc" }, { month: "desc" }],
  });

  let year: number;
  let month: number;
  if (!last) {
    const startYear = parseInt(activeYear.label.split("-")[0], 10);
    year = startYear;
    month = 9;
  } else {
    month = last.month + 1;
    year = last.year;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  const label = new Date(year, month - 1, 1).toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });

  await prisma.$transaction(async (tx) => {
    const newMonth = await tx.month.create({
      data: { year, month, label, academicYearId: activeYear.id },
    });

    // Récupérer toutes les dettes non encore reportées des mois clôturés de l'année active
    const unpaidPast = await tx.studentContribution.findMany({
      where: {
        status: { not: "PAID" },
        rolledOverAt: null,
        contribution: {
          month: {
            status: "CLOSED",
            academicYearId: activeYear.id,
          },
        },
      },
      include: {
        contribution: true,
      },
    });

    if (unpaidPast.length > 0) {
      // Regrouper par étudiant
      const byStudent = new Map<string, typeof unpaidPast>();
      for (const sc of unpaidPast) {
        const list = byStudent.get(sc.studentId) ?? [];
        list.push(sc);
        byStudent.set(sc.studentId, list);
      }

      // Créer une contribution de report dédiée sur le nouveau mois
      const carryoverContribution = await tx.contribution.create({
        data: {
          label: `Report de dette — ${label}`,
          amount: 0,
          frequency: "MONTHLY",
          monthId: newMonth.id,
        },
      });

      const now = new Date();

      for (const [studentId, items] of byStudent.entries()) {
        const carriedDebt = items.reduce(
          (sum, sc) => sum + (Number(sc.amount) - Number(sc.paidAmount)),
          0
        );

        if (carriedDebt > 0) {
          await tx.studentContribution.create({
            data: {
              studentId,
              contributionId: carryoverContribution.id,
              baseAmount: 0,
              carriedDebt,
              amount: carriedDebt,
              paidAmount: 0,
              status: "PENDING",
            },
          });
        }
      }

      await tx.studentContribution.updateMany({
        where: { id: { in: unpaidPast.map((u) => u.id) } },
        data: { rolledOverAt: now },
      });
    }
  });

  revalidatePath("/admin/finance/months");
  revalidatePath("/admin/finance/contributions");
  revalidatePath("/admin/finance");
}

export async function closeMonth(id: string) {
  await requireRole(ADMIN_ROLES);

  const month = await prisma.month.findUnique({ where: { id } });
  if (!month) throw new Error("Mois introuvable.");
  if (month.status === "CLOSED") {
    throw new Error("Ce mois est déjà clôturé.");
  }

  await prisma.month.update({
    where: { id },
    data: { status: "CLOSED", closedAt: new Date() },
  });
  revalidatePath("/admin/finance/months");
  revalidatePath("/admin/finance");
}

// ═══════════════════ PROMOTIONS ═══════════════════

const promotionSchema = z.object({
  name: z.string().min(2, "Le nom doit contenir au moins 2 caractères."),
  academicYear: z.string().min(4, "L'année académique est requise."),
});

export async function createPromotion(formData: FormData) {
  await requireRole(ADMIN_ROLES);

  const parsed = promotionSchema.parse({
    name: formData.get("name"),
    academicYear: formData.get("academicYear"),
  });

  // Empêche deux promotions avec le même academicYear (confusion)
  const exists = await prisma.promotion.findFirst({
    where: { academicYear: parsed.academicYear },
  });
  if (exists) {
    throw new Error(
      `Une promotion pour l'année académique "${parsed.academicYear}" existe déjà.`
    );
  }

  await prisma.promotion.create({ data: parsed });
  revalidatePath("/admin/finance/promotions");
}

export async function deletePromotion(id: string) {
  await requireRole(ADMIN_ROLES);

  const promotion = await prisma.promotion.findUnique({
    where: { id },
    include: { _count: { select: { students: true, contributions: true } } },
  });
  if (!promotion) throw new Error("Promotion introuvable.");

  if (promotion._count.students > 0) {
    throw new Error(
      `Impossible de supprimer : ${promotion._count.students} étudiant(s) sont encore inscrits.`
    );
  }

  await prisma.promotion.delete({ where: { id } });
  revalidatePath("/admin/finance/promotions");
  redirect("/admin/finance/promotions");
}

// ═══════════════════ DÉPARTEMENTS ═══════════════════

export async function createDepartment(formData: FormData) {
  await requireRole(ADMIN_ROLES);

  const promotionId = String(formData.get("promotionId"));
  const name = String(formData.get("name") || "").trim();

  if (name.length < 2) {
    throw new Error("Le nom du département doit contenir au moins 2 caractères.");
  }

  const exists = await prisma.department.findFirst({
    where: { promotionId, name: { equals: name, mode: "insensitive" } },
  });
  if (exists) {
    throw new Error(`Le département "${name}" existe déjà dans cette promotion.`);
  }

  await prisma.department.create({ data: { name, promotionId } });
  revalidatePath(`/admin/finance/promotions/${promotionId}`);
}

export async function deleteDepartment(id: string, promotionId: string) {
  await requireRole(ADMIN_ROLES);
  await prisma.department.delete({ where: { id } });
  revalidatePath(`/admin/finance/promotions/${promotionId}`);
}

// ═══════════════════ ÉTUDIANTS ═══════════════════

const studentSchema = z.object({
  lastName: z.string().min(1, "Le nom est requis."),
  middleName: z.string().optional().nullable(),
  firstName: z.string().min(1, "Le prénom est requis."),
  departmentId: z.string().min(1),
  promotionId: z.string().min(1),
});

async function assertDepartmentBelongsToPromotion(
  departmentId: string,
  promotionId: string
) {
  const dept = await prisma.department.findUnique({
    where: { id: departmentId },
    select: { promotionId: true },
  });
  if (!dept) throw new Error("Département introuvable.");
  if (dept.promotionId !== promotionId) {
    throw new Error(
      "Ce département n'appartient pas à la promotion sélectionnée."
    );
  }
}

export async function createStudent(formData: FormData) {
  await requireRole(ADMIN_ROLES);

  const parsed = studentSchema.parse({
    lastName: formData.get("lastName"),
    middleName: formData.get("middleName") || null,
    firstName: formData.get("firstName"),
    departmentId: formData.get("departmentId"),
    promotionId: formData.get("promotionId"),
  });

  const lastName = parsed.lastName.trim();
  const firstName = parsed.firstName.trim();
  const middleName = parsed.middleName?.trim() || null;

  await assertDepartmentBelongsToPromotion(
    parsed.departmentId,
    parsed.promotionId
  );

  const existing = await prisma.student.findFirst({
    where: {
      departmentId: parsed.departmentId,
      lastName: { equals: lastName, mode: "insensitive" },
      firstName: { equals: firstName, mode: "insensitive" },
      middleName: middleName
        ? { equals: middleName, mode: "insensitive" }
        : null,
    },
  });
  if (existing) {
    const fullName = `${lastName} ${middleName ?? ""} ${firstName}`
      .replace(/\s+/g, " ")
      .trim();
    throw new Error(
      `L'étudiant "${fullName}" existe déjà dans ce département.`
    );
  }

  await prisma.student.create({
    data: {
      lastName,
      middleName,
      firstName,
      departmentId: parsed.departmentId,
      promotionId: parsed.promotionId,
    },
  });

  revalidatePath(`/admin/finance/promotions/${parsed.promotionId}`);
}

export async function updateStudent(formData: FormData) {
  await requireRole(ADMIN_ROLES);

  const id = String(formData.get("id"));
  const promotionId = String(formData.get("promotionId"));
  const departmentId = String(formData.get("departmentId"));

  const lastName = String(formData.get("lastName") || "").trim();
  const firstName = String(formData.get("firstName") || "").trim();
  const middleNameRaw = String(formData.get("middleName") || "").trim();
  const middleName = middleNameRaw || null;

  if (!lastName) throw new Error("Le nom est requis.");
  if (!firstName) throw new Error("Le prénom est requis.");

  await assertDepartmentBelongsToPromotion(departmentId, promotionId);

  const existing = await prisma.student.findFirst({
    where: {
      id: { not: id },
      departmentId,
      lastName: { equals: lastName, mode: "insensitive" },
      firstName: { equals: firstName, mode: "insensitive" },
      middleName: middleName
        ? { equals: middleName, mode: "insensitive" }
        : null,
    },
  });
  if (existing) {
    const fullName = `${lastName} ${middleName ?? ""} ${firstName}`
      .replace(/\s+/g, " ")
      .trim();
    throw new Error(
      `Un étudiant avec le nom "${fullName}" existe déjà dans ce département.`
    );
  }

  await prisma.student.update({
    where: { id },
    data: { lastName, middleName, firstName, departmentId },
  });

  revalidatePath(`/admin/finance/promotions/${promotionId}`);
}

export async function deleteStudent(id: string, promotionId: string) {
  await requireRole(ADMIN_ROLES);
  await prisma.student.delete({ where: { id } });
  revalidatePath(`/admin/finance/promotions/${promotionId}`);
}

// ═══════════════════ CONTRIBUTIONS ═══════════════════

const contributionSchema = z.object({
  label: z.string().min(2, "Le libellé doit contenir au moins 2 caractères."),
  amount: z.coerce.number().positive("Le montant doit être positif."),
  frequency: z.enum(["WEEKLY", "MONTHLY", "ANNUAL"]),
  monthId: z.string().min(1),
  target: z.enum(["ALL", "PROMOTION", "DEPARTMENT", "STUDENT"]),
  promotionId: z.string().optional(),
  departmentId: z.string().optional(),
  studentId: z.string().optional(),
});

export async function createContribution(formData: FormData) {
  await requireRole(ADMIN_ROLES);

  // ✅ FIX : déclarer activeYear
  const activeYear = await getActiveYear();

  const raw = contributionSchema.parse({
    label: formData.get("label"),
    amount: formData.get("amount"),
    frequency: formData.get("frequency"),
    monthId: formData.get("monthId"),
    target: formData.get("target"),
    promotionId: (formData.get("promotionId") as string) || undefined,
    departmentId: (formData.get("departmentId") as string) || undefined,
    studentId: (formData.get("studentId") as string) || undefined,
  });

  // 1. Mois ouvert + dans l'année active
  const month = await prisma.month.findUnique({ where: { id: raw.monthId } });
  if (!month) throw new Error("Mois introuvable.");
  if (month.status !== "OPEN") throw new Error("Ce mois est clôturé.");
  // ✅ FIX : mois appartenant à l'année active
  if (month.academicYearId !== activeYear.id) {
    throw new Error(
      "Ce mois n'appartient pas à l'année académique active."
    );
  }

  // 2. Déterminer les étudiants + valider les cibles
  let studentIds: string[] = [];

  if (raw.target === "STUDENT") {
    if (!raw.studentId) throw new Error("Étudiant manquant.");
    const student = await prisma.student.findUnique({
      where: { id: raw.studentId },
      select: { id: true },
    });
    if (!student) throw new Error("Étudiant introuvable.");
    studentIds = [student.id];
  } else if (raw.target === "DEPARTMENT") {
    if (!raw.departmentId) throw new Error("Département manquant.");
    const dept = await prisma.department.findUnique({
      where: { id: raw.departmentId },
      select: { id: true },
    });
    if (!dept) throw new Error("Département introuvable.");
    const rows = await prisma.student.findMany({
      where: { departmentId: raw.departmentId },
      select: { id: true },
    });
    studentIds = rows.map((r) => r.id);
  } else if (raw.target === "PROMOTION") {
    if (!raw.promotionId) throw new Error("Promotion manquante.");
    const promo = await prisma.promotion.findUnique({
      where: { id: raw.promotionId },
      select: { id: true },
    });
    if (!promo) throw new Error("Promotion introuvable.");
    const rows = await prisma.student.findMany({
      where: { promotionId: raw.promotionId },
      select: { id: true },
    });
    studentIds = rows.map((r) => r.id);
  } else {
    const rows = await prisma.student.findMany({ select: { id: true } });
    studentIds = rows.map((r) => r.id);
  }

  if (studentIds.length === 0) {
    throw new Error("Aucun étudiant dans la portée choisie.");
  }

  // 3. Créer la contribution
  const contribution = await prisma.contribution.create({
    data: {
      label: raw.label,
      amount: raw.amount,
      frequency: raw.frequency,
      monthId: raw.monthId,
      ...(raw.target === "PROMOTION" && raw.promotionId
        ? { promotionId: raw.promotionId }
        : {}),
      ...(raw.target === "DEPARTMENT" && raw.departmentId
        ? { departmentId: raw.departmentId }
        : {}),
    },
  });

  // 4. Créer les attributions avec report de dette
  for (const studentId of studentIds) {
    const unpaidPast = await prisma.studentContribution.findMany({
      where: {
        studentId,
        status: { not: "PAID" },
        rolledOverAt: null,
        contribution: {
          month: {
            status: "CLOSED",
            academicYearId: activeYear.id,
          },
        },
      },
    });

    // ✅ FIX : calcul de carriedDebt restauré
    const carriedDebt = unpaidPast.reduce(
      (sum, sc) => sum + Number(sc.amount) - Number(sc.paidAmount),
      0
    );

    await prisma.studentContribution.create({
      data: {
        studentId,
        contributionId: contribution.id,
        baseAmount: raw.amount,
        carriedDebt,
        amount: raw.amount + carriedDebt,
      },
    });

    if (unpaidPast.length > 0) {
      await prisma.studentContribution.updateMany({
        where: { id: { in: unpaidPast.map((u) => u.id) } },
        data: { rolledOverAt: new Date() },
      });
    }
  }

  revalidatePath("/admin/finance/contributions");
  redirect("/admin/finance/contributions");
}

export async function updateStudentContributionAmount(formData: FormData) {
  await requireRole(ADMIN_ROLES);

  const id = String(formData.get("id"));
  const newBase = Number(formData.get("baseAmount"));
  const contributionId = String(formData.get("contributionId"));

  if (!Number.isFinite(newBase) || newBase < 0) {
    throw new Error("Le montant doit être un nombre positif ou nul.");
  }

  const sc = await prisma.studentContribution.findUnique({
    where: { id },
    include: { contribution: { include: { month: true } } },
  });
  if (!sc) throw new Error("Attribution introuvable.");
  if (sc.contributionId !== contributionId) {
    throw new Error(
      "Incohérence : cette attribution n'appartient pas à cette contribution."
    );
  }
  // ✅ FIX : bloque si mois clôturé
  if (sc.contribution.month.status === "CLOSED") {
    throw new Error("Impossible de modifier une attribution d'un mois clôturé.");
  }

  await prisma.studentContribution.update({
    where: { id },
    data: {
      baseAmount: newBase,
      amount: newBase + Number(sc.carriedDebt),
    },
  });

  revalidatePath(`/admin/finance/contributions/${contributionId}`);
}

export async function updateAllContributionAmounts(formData: FormData) {
  await requireRole(ADMIN_ROLES);

  const contributionId = String(formData.get("contributionId"));
  const newBase = Number(formData.get("baseAmount"));

  if (!Number.isFinite(newBase) || newBase < 0) {
    throw new Error("Le montant doit être un nombre positif ou nul.");
  }

  const contribution = await prisma.contribution.findUnique({
    where: { id: contributionId },
    include: { month: true },
  });
  if (!contribution) throw new Error("Contribution introuvable.");
  if (contribution.month.status === "CLOSED") {
    throw new Error(
      "Impossible de modifier une contribution d'un mois clôturé."
    );
  }

  const scs = await prisma.studentContribution.findMany({
    where: { contributionId },
  });

  await prisma.$transaction([
    ...scs.map((sc) =>
      prisma.studentContribution.update({
        where: { id: sc.id },
        data: {
          baseAmount: newBase,
          amount: newBase + Number(sc.carriedDebt),
        },
      })
    ),
    prisma.contribution.update({
      where: { id: contributionId },
      data: { amount: newBase },
    }),
  ]);

  revalidatePath(`/admin/finance/contributions/${contributionId}`);
}

export async function updatePaidAmount(formData: FormData) {
  await requireRole(ADMIN_ROLES);

  const id = String(formData.get("id"));
  const paidAmount = Number(formData.get("paidAmount"));
  const contributionId = String(formData.get("contributionId"));

  if (!Number.isFinite(paidAmount) || paidAmount < 0) {
    throw new Error("Le montant payé doit être un nombre positif ou nul.");
  }

  // ✅ FIX : include month pour vérifier clôture
  const sc = await prisma.studentContribution.findUnique({
    where: { id },
    include: { contribution: { include: { month: true } } },
  });
  if (!sc) throw new Error("Attribution introuvable.");
  if (sc.contributionId !== contributionId) {
    throw new Error(
      "Incohérence : cette attribution n'appartient pas à cette contribution."
    );
  }
  // ✅ FIX : bloque si mois clôturé
  if (sc.contribution.month.status === "CLOSED") {
    throw new Error("Impossible de modifier un paiement sur un mois clôturé.");
  }

  const total = Number(sc.amount);
  if (paidAmount > total) {
    throw new Error(
      `Le montant payé (${paidAmount.toLocaleString(
        "fr-FR"
      )}) dépasse le total dû (${total.toLocaleString("fr-FR")}).`
    );
  }

  const status: "PENDING" | "PARTIAL" | "PAID" =
    paidAmount <= 0 ? "PENDING" : paidAmount >= total ? "PAID" : "PARTIAL";

  await prisma.studentContribution.update({
    where: { id },
    data: {
      paidAmount,
      status,
      paidAt: status === "PAID" ? new Date() : null,
    },
  });

  revalidatePath(`/admin/finance/contributions/${contributionId}`);
}

export async function deleteContribution(id: string) {
  await requireRole(ADMIN_ROLES);

  const contribution = await prisma.contribution.findUnique({
    where: { id },
    include: { month: true },
  });
  if (!contribution) throw new Error("Contribution introuvable.");
  if (contribution.month.status === "CLOSED") {
    throw new Error(
      "Impossible de supprimer une contribution d'un mois clôturé. Réouvrez le mois d'abord."
    );
  }

  await prisma.contribution.delete({ where: { id } });
  revalidatePath("/admin/finance/contributions");
  redirect("/admin/finance/contributions");
}

// ═══════════════════ MARQUAGE PAIEMENT ═══════════════════

export async function markContributionPaid(formData: FormData) {
  await requireRole(ADMIN_ROLES);

  const id = String(formData.get("id"));
  const contributionId = String(formData.get("contributionId"));

  // ✅ FIX : include month
  const sc = await prisma.studentContribution.findUnique({
    where: { id },
    include: { contribution: { include: { month: true } } },
  });
  if (!sc) throw new Error("Attribution introuvable.");
  if (sc.contributionId !== contributionId) {
    throw new Error(
      "Incohérence : cette attribution n'appartient pas à cette contribution."
    );
  }
  if (sc.contribution.month.status === "CLOSED") {
    throw new Error("Impossible de modifier un paiement sur un mois clôturé.");
  }

  await prisma.studentContribution.update({
    where: { id },
    data: {
      paidAmount: sc.amount,
      status: "PAID",
      paidAt: new Date(),
    },
  });

  revalidatePath(`/admin/finance/contributions/${contributionId}`);
}

export async function markAllContributionsPaid(formData: FormData) {
  await requireRole(ADMIN_ROLES);

  const contributionId = String(formData.get("contributionId"));

  const contribution = await prisma.contribution.findUnique({
    where: { id: contributionId },
    include: { month: true },
  });
  if (!contribution) throw new Error("Contribution introuvable.");
  if (contribution.month.status === "CLOSED") {
    throw new Error(
      "Impossible de modifier une contribution d'un mois clôturé."
    );
  }

  await prisma.$executeRaw`
    UPDATE "StudentContribution"
    SET 
      "paidAmount" = "amount",
      "status" = 'PAID',
      "paidAt" = NOW(),
      "updatedAt" = NOW()
    WHERE "contributionId" = ${contributionId}
      AND "status" <> 'PAID'
  `;

  revalidatePath(`/admin/finance/contributions/${contributionId}`);
}

export async function markContributionsPaidByIds(
  ids: string[],
  contributionId: string
) {
  await requireRole(ADMIN_ROLES);
  if (ids.length === 0) return;

  const contribution = await prisma.contribution.findUnique({
    where: { id: contributionId },
    include: { month: true },
  });
  if (!contribution) throw new Error("Contribution introuvable.");
  if (contribution.month.status === "CLOSED") {
    throw new Error(
      "Impossible de modifier une contribution d'un mois clôturé."
    );
  }

  const scs = await prisma.studentContribution.findMany({
    where: {
      id: { in: ids },
      contributionId,
      status: { not: "PAID" },
    },
    select: { id: true, amount: true },
  });

  if (scs.length === 0) return;

  await prisma.$transaction(
    scs.map((sc) =>
      prisma.studentContribution.update({
        where: { id: sc.id },
        data: {
          paidAmount: sc.amount,
          status: "PAID",
          paidAt: new Date(),
        },
      })
    )
  );

  revalidatePath(`/admin/finance/contributions/${contributionId}`);
}

// ═══════════════════ DÉPENSES ═══════════════════

const expenseSchema = z.object({
  label: z.string().min(2, "Le motif doit contenir au moins 2 caractères."),
  amount: z.coerce.number().positive("Le montant doit être positif."),
  date: z.string().optional(),
  description: z.string().optional(),
});

export async function createExpense(formData: FormData) {
  await requireRole(ADMIN_ROLES);

  const activeYear = await getActiveYear();

  const parsed = expenseSchema.parse({
    label: formData.get("label"),
    amount: formData.get("amount"),
    date: (formData.get("date") as string) || undefined,
    description: (formData.get("description") as string) || undefined,
  });

  await prisma.$transaction(async (tx) => {
    const [collected, expenses] = await Promise.all([
      tx.studentContribution.aggregate({
        _sum: { paidAmount: true },
        where: {
          contribution: { month: { academicYearId: activeYear.id } },
        },
      }),
      tx.expense.aggregate({
        _sum: { amount: true },
        where: { academicYearId: activeYear.id },
      }),
    ]);

    const caisse =
      Number(collected._sum.paidAmount ?? 0) -
      Number(expenses._sum.amount ?? 0);

    if (parsed.amount > caisse) {
      throw new Error(
        `Caisse insuffisante : ${caisse.toLocaleString(
          "fr-FR"
        )} disponible, ${parsed.amount.toLocaleString("fr-FR")} demandé.`
      );
    }

    await tx.expense.create({
      data: {
        label: parsed.label,
        amount: parsed.amount,
        date: parsed.date ? new Date(parsed.date) : new Date(),
        description: parsed.description || null,
        academicYearId: activeYear.id,
      },
    });
  });

  revalidatePath("/admin/finance/depenses");
  revalidatePath("/admin/finance");
  revalidatePath("/finance");
}

export async function deleteExpense(id: string) {
  await requireRole(ADMIN_ROLES);
  await prisma.expense.delete({ where: { id } });
  revalidatePath("/admin/finance/depenses");
  revalidatePath("/admin/finance");
  revalidatePath("/finance");
}

// ═══════════════════ IMPORT CSV ═══════════════════

function parseCSV(text: string): string[][] {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  let i = 0;

  while (i < text.length) {
    const c = text[i];

    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      cell += c;
      i++;
      continue;
    }

    if (c === '"') {
      inQuotes = true;
      i++;
      continue;
    }

    if (c === "," || c === ";") {
      row.push(cell);
      cell = "";
      i++;
      continue;
    }

    if (c === "\r") {
      i++;
      continue;
    }

    if (c === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i++;
      continue;
    }

    cell += c;
    i++;
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.trim().length > 0));
}

function isHeaderRow(row: string[]): boolean {
  if (!row[0]) return false;
  const first = row[0].toLowerCase().trim();
  return [
    "nom",
    "lastname",
    "last name",
    "last_name",
    "prénom",
    "prenom",
    "firstname",
    "first name",
    "first_name",
  ].includes(first);
}

export type ImportResult = {
  imported: number;
  skipped: number;
  errors: string[];
  total: number;
};

export async function importStudentsCSV(
  formData: FormData
): Promise<ImportResult> {
  await requireRole(ADMIN_ROLES);

  const promotionId = String(formData.get("promotionId"));
  const departmentId = String(formData.get("departmentId"));
  const file = formData.get("file") as File | null;

  if (!file || file.size === 0) {
    throw new Error("Veuillez sélectionner un fichier CSV.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Le fichier est trop volumineux (5 Mo maximum).");
  }

  await assertDepartmentBelongsToPromotion(departmentId, promotionId);

  const text = await file.text();
  const rows = parseCSV(text);

  if (rows.length === 0) {
    throw new Error("Le fichier CSV est vide ou mal formaté.");
  }

  const hasHeader = isHeaderRow(rows[0]);
  const dataRows = hasHeader ? rows.slice(1) : rows;

  if (dataRows.length === 0) {
    throw new Error("Le fichier ne contient aucune ligne de données.");
  }

  const existing = await prisma.student.findMany({
    where: { departmentId },
    select: { lastName: true, middleName: true, firstName: true },
  });
  const existingKeys = new Set(
    existing.map(
      (s) =>
        `${s.lastName.toLowerCase()}|${(s.middleName ?? "").toLowerCase()}|${s.firstName.toLowerCase()}`
    )
  );

  const toCreate: Array<{
    lastName: string;
    middleName: string | null;
    firstName: string;
  }> = [];
  const newKeys = new Set<string>();
  const errors: string[] = [];
  let skipped = 0;

  dataRows.forEach((row, idx) => {
    const lineNum = idx + (hasHeader ? 2 : 1);

    const col1 = (row[0] ?? "").trim();
    const col2 = (row[1] ?? "").trim();
    const col3 = (row[2] ?? "").trim();

    let lastName: string;
    let middleName: string | null;
    let firstName: string;

    if (row.length >= 3) {
      lastName = col1;
      middleName = col2 || null;
      firstName = col3;
    } else if (row.length === 2) {
      lastName = col1;
      middleName = null;
      firstName = col2;
    } else {
      errors.push(`Ligne ${lineNum} : ligne incomplète (au moins 2 colonnes).`);
      skipped++;
      return;
    }

    if (!lastName || !firstName) {
      errors.push(`Ligne ${lineNum} : nom et prénom sont requis.`);
      skipped++;
      return;
    }

    const key = `${lastName.toLowerCase()}|${(
      middleName ?? ""
    ).toLowerCase()}|${firstName.toLowerCase()}`;

    // ✅ FIX : fullName calculé AVANT la template string
    const fullName = `${lastName} ${middleName ?? ""} ${firstName}`
      .replace(/\s+/g, " ")
      .trim();

    if (existingKeys.has(key)) {
      errors.push(
        `Ligne ${lineNum} : "${fullName}" existe déjà dans ce département.`
      );
      skipped++;
      return;
    }

    if (newKeys.has(key)) {
      errors.push(
        `Ligne ${lineNum} : "${fullName}" est en double dans le fichier.`
      );
      skipped++;
      return;
    }

    newKeys.add(key);
    toCreate.push({ lastName, middleName, firstName });
  });

  if (toCreate.length > 0) {
    await prisma.student.createMany({
      data: toCreate.map((s) => ({
        ...s,
        departmentId,
        promotionId,
      })),
      skipDuplicates: true,
    });
  }

  revalidatePath(`/admin/finance/promotions/${promotionId}`);

  return {
    imported: toCreate.length,
    skipped,
    errors: errors.slice(0, 20),
    total: dataRows.length,
  };
}

export async function updatePromotion(formData: FormData) {
  await requireRole(ADMIN_ROLES);

  const id = String(formData.get("id") || "").trim();
  const name = String(formData.get("name") || "").trim();

  if (!id) throw new Error("Identifiant de promotion manquant.");
  if (name.length < 2) {
    throw new Error("Le nom doit contenir au moins 2 caractères.");
  }

  const promotion = await prisma.promotion.findUnique({ where: { id } });
  if (!promotion) throw new Error("Promotion introuvable.");

  await prisma.promotion.update({
    where: { id },
    data: { name },
  });

  revalidatePath("/admin/finance/promotions");
  revalidatePath(`/admin/finance/promotions/${id}`);
}