"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { MINISTRY_KIND_LABEL, ROLE_LABEL } from "@/lib/committee";
import { after } from "next/server";
import { destroyCloudinaryAsset, extractPublicId } from "@/lib/cloudinary";

const ROLES: any = ["ADMIN", "SUPER_ADMIN"];

// ═══════════════════ HELPERS IMAGES ═══════════════════

/**
 * Extrait l'URL d'une photo depuis FormData.
 * Gère 3 cas :
 *  - "" (vide) → null
 *  - URL directe "https://..." → l'URL
 *  - JSON `{url, publicId}` (issu du CloudinaryUploader simple) → l'URL
 */
function parseMemberPhoto(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("http")) return trimmed;

  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === "object" && typeof parsed.url === "string") {
      return parsed.url;
    }
  } catch {
    // ignore
  }
  return null;
}

// ═══════════════════ COMITÉS ═══════════════════

const committeeSchema = z.object({
  name: z.string().min(2),
  year: z.string().min(4),
});

export async function createCommittee(formData: FormData) {
  await requireRole(ROLES);
  const parsed = committeeSchema.parse({
    name: formData.get("name"),
    year: formData.get("year"),
  });

  const active = await prisma.committee.findFirst({
    where: { status: "ACTIVE" },
  });
  if (active) throw new Error("Un comité actif existe déjà. Archivez-le avant.");

  const committee = await prisma.committee.create({ data: parsed });

  const standardMinistries: Array<{
    kind: any;
    name: string;
    order: number;
  }> = [
    { kind: "PLAN_FINANCE", name: MINISTRY_KIND_LABEL.PLAN_FINANCE, order: 1 },
    { kind: "AFFAIRES_SOCIALES", name: MINISTRY_KIND_LABEL.AFFAIRES_SOCIALES, order: 2 },
    { kind: "COMMUNICATION", name: MINISTRY_KIND_LABEL.COMMUNICATION, order: 3 },
    { kind: "CULTURE_ART", name: MINISTRY_KIND_LABEL.CULTURE_ART, order: 4 },
    { kind: "SPORT_LOISIR", name: MINISTRY_KIND_LABEL.SPORT_LOISIR, order: 5 },
    { kind: "DEFENSE", name: MINISTRY_KIND_LABEL.DEFENSE, order: 6 },
    { kind: "LITURGIE", name: MINISTRY_KIND_LABEL.LITURGIE, order: 7 },
    { kind: "AFFAIRES_SCIENTIFIQUES", name: MINISTRY_KIND_LABEL.AFFAIRES_SCIENTIFIQUES, order: 8 },
    { kind: "LOGISTIQUE", name: MINISTRY_KIND_LABEL.LOGISTIQUE, order: 9 },
  ];

  await prisma.ministry.createMany({
    data: standardMinistries.map((m) => ({
      committeeId: committee.id,
      name: m.name,
      kind: m.kind,
      displayOrder: m.order,
    })),
  });

  revalidatePath("/admin/comite");
  redirect(`/admin/comite/${committee.id}`);
}

export async function archiveCommittee(id: string) {
  await requireRole(ROLES);
  await prisma.committee.update({
    where: { id },
    data: { status: "ARCHIVED", archivedAt: new Date() },
  });
  revalidatePath("/admin/comite");
  revalidatePath("/comite");
}

// ═══════════════════ MINISTÈRES ═══════════════════

export async function createMinistry(formData: FormData) {
  await requireRole(ROLES);
  const committeeId = String(formData.get("committeeId"));
  const name = String(formData.get("name")).trim();
  if (name.length < 2) throw new Error("Nom trop court");

  await prisma.ministry.create({
    data: { committeeId, name, kind: "AUTRE", displayOrder: 99 },
  });
  revalidatePath(`/admin/comite/${committeeId}`);
  revalidatePath("/comite");
}

export async function deleteMinistry(id: string, committeeId: string) {
  await requireRole(ROLES);
  await prisma.ministry.delete({ where: { id } });
  revalidatePath(`/admin/comite/${committeeId}`);
  revalidatePath("/comite");
}

// ═══════════════════ MEMBRES ═══════════════════

const memberSchema = z.object({
  fullName: z.string().min(2),
  role: z.enum([
    "DELEGUE",
    "DIR_CAB",
    "VICE_DELEGUE",
    "SECRETAIRE_GENERAL",
    "TRESORIER",
    "MINISTRE",
    "VICE_MINISTRE",
  ]),
  ministryId: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  bio: z.string().optional(),
});

// ─── CREATE ───────────────────────────────────────
export async function createMember(formData: FormData) {
  await requireRole(ROLES);
  const committeeId = String(formData.get("committeeId"));

  const parsed = memberSchema.parse({
    fullName: formData.get("fullName"),
    role: formData.get("role"),
    ministryId: (formData.get("ministryId") as string) || undefined,
    email: (formData.get("email") as string) || "",
    phone: (formData.get("phone") as string) || "",
    whatsapp: (formData.get("whatsapp") as string) || "",
    bio: (formData.get("bio") as string) || "",
  });

  // Unicité des rôles du bureau (DELEGUE, DIR_CAB, etc.)
  if (
    [
      "DELEGUE",
      "DIR_CAB",
      "VICE_DELEGUE",
      "SECRETAIRE_GENERAL",
      "TRESORIER",
    ].includes(parsed.role)
  ) {
    const existing = await prisma.committeeMember.findFirst({
      where: { committeeId, role: parsed.role as any },
    });
    if (existing) {
      throw new Error(
        `Un ${ROLE_LABEL[parsed.role]} est déjà enregistré pour ce comité.`
      );
    }
  }

  // Photo (URL Cloudinary)
  const photoUrl = parseMemberPhoto(formData.get("photo") as string | null);

  await prisma.committeeMember.create({
    data: {
      committeeId,
      fullName: parsed.fullName,
      role: parsed.role as any,
      ministryId: parsed.ministryId || null,
      email: parsed.email || null,
      phone: parsed.phone || null,
      whatsapp: parsed.whatsapp || null,
      bio: parsed.bio || null,
      photoUrl,
    },
  });

  revalidatePath(`/admin/comite/${committeeId}`);
  revalidatePath("/comite");
}

// ─── UPDATE ───────────────────────────────────────
export async function updateMember(formData: FormData) {
  await requireRole(ROLES);
  const id = String(formData.get("id"));
  const committeeId = String(formData.get("committeeId"));

  let parsed;
  try {
    parsed = memberSchema.parse({
      fullName: formData.get("fullName"),
      role: formData.get("role"),
      ministryId: (formData.get("ministryId") as string) || undefined,
      email: (formData.get("email") as string) || "",
      phone: (formData.get("phone") as string) || "",
      whatsapp: (formData.get("whatsapp") as string) || "",
      bio: (formData.get("bio") as string) || "",
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      // ✅ Zod 4 : `.issues` (l'alias `.errors` a été supprimé)
      throw new Error(
        "Champs invalides : " +
          err.issues
            .map((e) => `${e.path.join(".")} (${e.message})`)
            .join(", ")
      );
    }
    throw err;
  }

  const current = await prisma.committeeMember.findUnique({ where: { id } });
  if (!current) throw new Error("Membre introuvable.");

  // Unicité du rôle (en excluant le membre lui-même)
  if (
    [
      "DELEGUE",
      "DIR_CAB",
      "VICE_DELEGUE",
      "SECRETAIRE_GENERAL",
      "TRESORIER",
    ].includes(parsed.role) &&
    parsed.role !== current.role
  ) {
    const existing = await prisma.committeeMember.findFirst({
      where: {
        id: { not: id },
        committeeId,
        role: parsed.role as any,
      },
    });
    if (existing) {
      throw new Error(
        `Un ${ROLE_LABEL[parsed.role]} est déjà enregistré pour ce comité.`
      );
    }
  }

  const newPhotoUrl = parseMemberPhoto(formData.get("photo") as string | null);
  const photoChanged = newPhotoUrl && newPhotoUrl !== current.photoUrl;

  try {
    await prisma.committeeMember.update({
      where: { id },
      data: {
        fullName: parsed.fullName,
        role: parsed.role as any,
        ministryId: parsed.ministryId || null,
        email: parsed.email || null,
        phone: parsed.phone || null,
        whatsapp: parsed.whatsapp || null,
        bio: parsed.bio || null,
        ...(newPhotoUrl ? { photoUrl: newPhotoUrl } : {}),
      },
    });
  } catch (err: any) {
    console.error("[updateMember] Prisma error:", err);
    throw new Error(
      "Impossible de mettre à jour le membre. Vérifiez les données et réessayez."
    );
  }

  // Nettoyage Cloudinary si la photo a été remplacée
  if (photoChanged && current.photoUrl) {
    after(async () => {
      const publicId = extractPublicId(current.photoUrl!);
      if (publicId) await destroyCloudinaryAsset(publicId);
    });
  }

  revalidatePath(`/admin/comite/${committeeId}`);
  revalidatePath("/comite");
}

// ─── DELETE ───────────────────────────────────────
export async function deleteMember(id: string, committeeId: string) {
  await requireRole(ROLES);

  const member = await prisma.committeeMember.findUnique({ where: { id } });
  if (!member) return;

  await prisma.committeeMember.delete({ where: { id } });

  // Nettoyage Cloudinary en arrière-plan
  if (member.photoUrl) {
    after(async () => {
      const publicId = extractPublicId(member.photoUrl!);
      if (publicId) await destroyCloudinaryAsset(publicId);
    });
  }

  revalidatePath(`/admin/comite/${committeeId}`);
  revalidatePath("/comite");
}