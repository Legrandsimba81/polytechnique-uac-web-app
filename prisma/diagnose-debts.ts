// import { PrismaClient } from "@prisma/client";

// const prisma = new PrismaClient();

// async function main() {
//   const activeYear = await prisma.academicYear.findFirst({
//     where: { status: "ACTIVE" },
//   });

//   if (!activeYear) {
//     console.log("❌ Aucune année académique active.");
//     return;
//   }

//   console.log(`\n📅 Année active : ${activeYear.label} (id: ${activeYear.id})\n`);

//   const allMonths = await prisma.month.findMany({
//     where: { academicYearId: activeYear.id },
//     orderBy: [{ year: "asc" }, { month: "asc" }],
//     include: { _count: { select: { contributions: true } } },
//   });

//   console.log(`📆 Mois de l'année ${activeYear.label} :`);
//   for (const m of allMonths) {
//     console.log(
//       `   - ${m.label} [${m.status}] · ${m._count.contributions} contribution(s)`
//     );
//   }

//   // Vérifier que TOUS les mois ont bien un academicYearId
//   const orphanMonths = await prisma.month.findMany({
//     where: { academicYearId: null },
//   });
//   if (orphanMonths.length > 0) {
//     console.log(
//       `\n⚠️  ${orphanMonths.length} mois sans année académique : ${orphanMonths.map((m) => m.label).join(", ")}`
//     );
//   }

//   const activeMonth = allMonths.find((m) => m.status === "OPEN");
//   const closedMonths = allMonths.filter((m) => m.status === "CLOSED");

//   if (!activeMonth) {
//     console.log("\n❌ Aucun mois ouvert — impossible de créer une contribution.");
//     return;
//   }

//   console.log(`\n✅ Mois ouvert : ${activeMonth.label}`);
//   console.log(`✅ Mois clôturés : ${closedMonths.map((m) => m.label).join(", ") || "aucun"}\n`);

//   if (closedMonths.length === 0) {
//     console.log("⚠️  Aucun mois clôturé → aucune dette à reporter.\n");
//     return;
//   }

//   // Analyser chaque étudiant
//   const students = await prisma.student.findMany({
//     include: {
//       contributions: {
//         include: {
//           contribution: {
//             include: { month: true },
//           },
//         },
//         orderBy: { createdAt: "asc" },
//       },
//     },
//     orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
//   });

//   let studentsWithDebt = 0;
//   let studentsWithActiveContribution = 0;

//   for (const student of students) {
//     const fullName = `${student.lastName} ${student.middleName ?? ""} ${student.firstName}`
//       .replace(/\s+/g, " ")
//       .trim();

//     // Dettes dans mois CLOSED de l'année active
//     const debtInClosedMonths = student.contributions.filter(
//       (sc) =>
//         sc.contribution.month.status === "CLOSED" &&
//         sc.contribution.month.academicYearId === activeYear.id &&
//         sc.status !== "PAID"
//     );

//     // Attributions dans le mois actif (décembre)
//     const activeMonthAttributions = student.contributions.filter(
//       (sc) => sc.contribution.month.id === activeMonth.id
//     );

//     if (debtInClosedMonths.length === 0) continue;
//     studentsWithDebt++;

//     const totalDebt = debtInClosedMonths.reduce(
//       (sum, sc) => sum + Number(sc.amount) - Number(sc.paidAmount),
//       0
//     );

//     console.log(`\n👤 ${fullName}`);
//     console.log(`   Dettes détectées dans mois clôturés : ${totalDebt}`);

//     for (const sc of debtInClosedMonths) {
//       const rem = Number(sc.amount) - Number(sc.paidAmount);
//       console.log(
//         `   · [${sc.contribution.month.label}] ${sc.contribution.label}`
//       );
//       console.log(
//         `     amount=${Number(sc.amount)}, paid=${Number(sc.paidAmount)}, remaining=${rem}, status=${sc.status}, rolledOverAt=${sc.rolledOverAt ? "⚠️ DÉJÀ REPORTÉE" : "null (OK)"}`
//       );
//     }

//     if (activeMonthAttributions.length > 0) {
//       studentsWithActiveContribution++;
//       console.log(`   Attributions dans ${activeMonth.label} :`);
//       for (const sc of activeMonthAttributions) {
//         console.log(
//           `     · ${sc.contribution.label} : base=${Number(sc.baseAmount)}, dette=${Number(sc.carriedDebt)}, total=${Number(sc.amount)}, paid=${Number(sc.paidAmount)}`
//         );
//         if (Number(sc.carriedDebt) === 0) {
//           console.log(`     ⚠️  carriedDebt=0 → la dette n'a PAS été reportée !`);
//         }
//       }
//     } else {
//       console.log(`   ⚠️  Aucune attribution dans ${activeMonth.label}`);
//     }
//   }

//   console.log(`\n\n📊 RÉSUMÉ :`);
//   console.log(`   Étudiants avec dette dans mois clôturés : ${studentsWithDebt}`);
//   console.log(`   Étudiants avec attribution dans ${activeMonth.label} : ${studentsWithActiveContribution}`);

//   if (studentsWithDebt > 0 && studentsWithActiveContribution === 0) {
//     console.log(
//       `\n🔴 PROBLÈME DÉTECTÉ : aucune contribution active → les dettes ne peuvent pas être reportées.`
//     );
//   }
// }

// main().finally(() => prisma.$disconnect());