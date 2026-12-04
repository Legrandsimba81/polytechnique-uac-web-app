"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { PORTFOLIO_ROLES } from "@/lib/portfolio";
import { uniquePortfolioSlug } from "@/lib/slug-portfolio";

async function requirePortfolioUser() {
  const session = await auth();
  const user = session?.user as any;
  if (!user || !PORTFOLIO_ROLES.includes(user.role)) {
    throw new Error("Accès refusé.");
  }
  return user;
}

// ─── Helpers ──────────────────────────────────────
function parseCoverImage(raw: string | null): string | null {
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
    /* ignore */
  }
  return null;
}

function parseWorks(raw: string | null): {
  title: string;
  description: string | null;
  imageUrl: string | null;
  externalUrl: string | null;
  projectId: string | null;
}[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((w) => w && typeof w.title === "string" && w.title.trim())
      .map((w) => ({
        title: w.title.trim(),
        description: w.description?.trim() || null,
        imageUrl: w.imageUrl?.trim() || null,
        externalUrl: w.externalUrl?.trim() || null,
        projectId: w.projectId?.trim() || null,
      }));
  } catch {
    return [];
  }
}

// ─── Schéma ───────────────────────────────────────
const portfolioSchema = z.object({
  slug: z
    .string()
    .min(2, "Slug trop court.")
    .max(60, "Slug trop long.")
    .regex(/^[a-z0-9-]+$/, "Slug invalide (a-z, 0-9, - uniquement)."),
  headline: z.string().max(120).optional().or(z.literal("")),
  bio: z.string().max(2000).optional().or(z.literal("")),
  contactEmail: z.string().email().optional().or(z.literal("")),
  phone: z.string().max(30).optional().or(z.literal("")),
  location: z.string().max(100).optional().or(z.literal("")),
  website: z.string().url().optional().or(z.literal("")),
  github: z.string().url().optional().or(z.literal("")),
  linkedin: z.string().url().optional().or(z.literal("")),
  twitter: z.string().url().optional().or(z.literal("")),
  skills: z.string().or(z.literal("")),
  isPublic: z.boolean(),
});

// ─── Update ───────────────────────────────────────
export async function updatePortfolio(formData: FormData) {
  const user = await requirePortfolioUser();
  const id = String(formData.get("id"));

  const portfolio = await prisma.portfolio.findUnique({ where: { id } });
  if (!portfolio) throw new Error("Portfolio introuvable.");
  if (portfolio.userId !== user.id) {
    throw new Error("Vous ne pouvez modifier que votre propre portfolio.");
  }

  const parsed = portfolioSchema.parse({
    slug: String(formData.get("slug") ?? "").toLowerCase().trim(),
    headline: (formData.get("headline") as string) || "",
    bio: (formData.get("bio") as string) || "",
    contactEmail: (formData.get("contactEmail") as string) || "",
    phone: (formData.get("phone") as string) || "",
    location: (formData.get("location") as string) || "",
    website: (formData.get("website") as string) || "",
    github: (formData.get("github") as string) || "",
    linkedin: (formData.get("linkedin") as string) || "",
    twitter: (formData.get("twitter") as string) || "",
    skills: (formData.get("skills") as string) || "",
    isPublic: formData.get("isPublic") === "on",
  });

  if (parsed.slug !== portfolio.slug) {
    const exists = await prisma.portfolio.findUnique({
      where: { slug: parsed.slug },
      select: { id: true },
    });
    if (exists) throw new Error("Ce slug est déjà utilisé.");
  }

  const works = parseWorks(formData.get("works") as string | null);
  const avatar = parseCoverImage(formData.get("avatar") as string | null);
  const coverImage = parseCoverImage(formData.get("coverImage") as string | null);
  const skills = parsed.skills
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const oldSlug = portfolio.slug;

  await prisma.$transaction([
    prisma.portfolio.update({
      where: { id },
      data: {
        slug: parsed.slug,
        headline: parsed.headline || null,
        bio: parsed.bio || null,
        contactEmail: parsed.contactEmail || null,
        phone: parsed.phone || null,
        location: parsed.location || null,
        website: parsed.website || null,
        github: parsed.github || null,
        linkedin: parsed.linkedin || null,
        twitter: parsed.twitter || null,
        skills,
        isPublic: parsed.isPublic,
        ...(avatar ? { avatar } : {}),
        ...(coverImage ? { coverImage } : {}),
      },
    }),
    prisma.portfolioWork.deleteMany({ where: { portfolioId: id } }),
    prisma.portfolioWork.createMany({
      data: works.map((w, i) => ({
        portfolioId: id,
        title: w.title,
        description: w.description,
        imageUrl: w.imageUrl,
        externalUrl: w.externalUrl,
        projectId: w.projectId,
        order: i,
      })),
    }),
  ]);

  revalidatePath("/portfolios");
  revalidatePath(`/portfolio/${oldSlug}`);
  if (parsed.slug !== oldSlug) revalidatePath(`/portfolio/${parsed.slug}`);
  redirect(`/portfolio/${parsed.slug}`);
}

// ─── Rating 1–5 ───────────────────────────────────
export async function ratePortfolio(portfolioId: string, value: number) {
  const session = await auth();
  const userId = (session?.user as any)?.id;
  if (!userId) redirect("/login");

  if (!Number.isInteger(value) || value < 1 || value > 5) {
    throw new Error("Note invalide (1 à 5).");
  }

  const portfolio = await prisma.portfolio.findUnique({
    where: { id: portfolioId },
    select: { id: true, userId: true, slug: true },
  });
  if (!portfolio) throw new Error("Portfolio introuvable.");
  if (portfolio.userId === userId) {
    throw new Error("Vous ne pouvez pas noter votre propre portfolio.");
  }

  await prisma.$transaction(async (tx) => {
    const existing = await tx.portfolioRating.findUnique({
      where: { portfolioId_userId: { portfolioId, userId } },
    });

    if (existing) {
      if (existing.value === value) return;
      await tx.portfolioRating.update({
        where: { id: existing.id },
        data: { value },
      });
      await tx.portfolio.update({
        where: { id: portfolioId },
        data: { ratingSum: { increment: value - existing.value } },
      });
    } else {
      await tx.portfolioRating.create({ data: { portfolioId, userId, value } });
      await tx.portfolio.update({
        where: { id: portfolioId },
        data: {
          ratingSum: { increment: value },
          ratingCount: { increment: 1 },
        },
      });
    }

    const fresh = await tx.portfolio.findUnique({
      where: { id: portfolioId },
      select: { ratingSum: true, ratingCount: true },
    });
    if (fresh) {
      const avg = fresh.ratingCount > 0 ? fresh.ratingSum / fresh.ratingCount : 0;
      await tx.portfolio.update({
        where: { id: portfolioId },
        data: { averageRating: avg },
      });
    }
  });

  revalidatePath(`/portfolio/${portfolio.slug}`);
  revalidatePath("/portfolios");
}

export async function createMyPortfolio() {
  const user = await requirePortfolioUser();

  const existing = await prisma.portfolio.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (existing) {
    redirect("/profil/portfolio/edit");
  }

  const slug = await uniquePortfolioSlug(
    user.name ?? `etudiant-${user.id.slice(-6)}`
  );

  await prisma.portfolio.create({
    data: { userId: user.id, slug, isPublic: true },
  });

  revalidatePath("/portfolios");
  revalidatePath("/profil");
  redirect("/profil/portfolio/edit");
}