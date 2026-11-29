// import { PrismaClient } from "@prisma/client";

// const prisma = new PrismaClient();

// async function main() {
//   // Si aucune année académique n'existe, en créer une
//   const existing = await prisma.academicYear.findFirst();
//   if (existing) {
//     console.log(`ℹ️  Année existante : ${existing.label} (${existing.status})`);
//     return;
//   }

//   // Déduire le label à partir des mois existants ou du mois courant
//   const firstMonth = await prisma.month.findFirst({
//     orderBy: [{ year: "asc" }, { month: "asc" }],
//   });

//   let label: string;
//   if (firstMonth) {
//     // Si on a Septembre 2025, l'année académique est 2025-2026
//     label = `${firstMonth.year}-${firstMonth.year + 1}`;
//   } else {
//     const year = new Date().getFullYear();
//     label = `${year}-${year + 1}`;
//   }

//   const year = await prisma.academicYear.create({
//     data: { label, status: "ACTIVE" },
//   });

//   // Lier tous les mois et dépenses existants à cette année
//   const monthsUpdated = await prisma.month.updateMany({
//     where: { academicYearId: null },
//     data: { academicYearId: year.id },
//   });

//   const expensesUpdated = await prisma.expense.updateMany({
//     where: { academicYearId: null },
//     data: { academicYearId: year.id },
//   });

//   console.log(`✅ Année "${label}" créée`);
//   console.log(`   ${monthsUpdated.count} mois liés`);
//   console.log(`   ${expensesUpdated.count} dépenses liées`);
// }

// main().finally(() => prisma.$disconnect());