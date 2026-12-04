import { prisma } from "@/lib/prisma";

function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function uniquePortfolioSlug(base: string): Promise<string> {
  const root = slugify(base) || "portfolio";
  let candidate = root;
  let i = 1;
  while (await prisma.portfolio.findUnique({ where: { slug: candidate } })) {
    candidate = `${root}-${i++}`;
    if (i > 100) {
      candidate = `${root}-${Date.now().toString(36)}`;
      break;
    }
  }
  return candidate;
}