import { prisma } from "./prisma";

export async function getActiveYear() {
  const year = await prisma.academicYear.findFirst({
    where: { status: "ACTIVE" },
  });
  if (!year) {
    throw new Error(
      "Aucune année académique active. Lancez `npx tsx prisma/seed-academic-year.ts`."
    );
  }
  return year;
}

export async function getActiveYearOrNull() {
  return prisma.academicYear.findFirst({ where: { status: "ACTIVE" } });
}

export function nextAcademicYearLabel(label: string): string {
  // "2025-2026" -> "2026-2027"
  const match = label.match(/^(\d{4})-(\d{4})$/);
  if (match) {
    const start = parseInt(match[1], 10);
    const end = parseInt(match[2], 10);
    return `${start + 1}-${end + 1}`;
  }
  // Fallback : année civile suivante
  const year = new Date().getFullYear();
  return `${year}-${year + 1}`;
}