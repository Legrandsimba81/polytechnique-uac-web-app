import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { uniquePortfolioSlug } from "@/lib/slug-portfolio";

export const PORTFOLIO_ROLES = [
  "STUDENT",
  "ADMIN",
  "SUPER_ADMIN",
  "FINANCE",
] as const;

export async function getOrCreateMyPortfolio() {
  const session = await auth();
  const user = session?.user as any;
  if (!user || !PORTFOLIO_ROLES.includes(user.role)) {
    throw new Error(
      "Accès refusé. Vous devez être étudiant pour gérer un portfolio."
    );
  }

  let portfolio = await prisma.portfolio.findUnique({
    where: { userId: user.id },
  });
  if (portfolio) return portfolio;

  const slug = await uniquePortfolioSlug(
    user.name ?? `etudiant-${user.id.slice(-6)}`
  );
  portfolio = await prisma.portfolio.create({
    data: { userId: user.id, slug, isPublic: true },
  });
  return portfolio;
}
