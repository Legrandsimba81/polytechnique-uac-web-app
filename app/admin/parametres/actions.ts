"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { promises as fs } from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";

const SUPER_ONLY: any = ["SUPER_ADMIN"];

async function uploadAsset(file: File, prefix: string): Promise<string | null> {
  if (!file || file.size === 0) return null;
  const allowed = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/svg+xml",
    "image/x-icon",
  ];
  if (!allowed.includes(file.type)) throw new Error("Format non supporté.");
  if (file.size > 2 * 1024 * 1024)
    throw new Error("Fichier trop volumineux (2 Mo max).");

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "png";
  const dir = path.join(process.cwd(), "public", "uploads", "settings");
  await fs.mkdir(dir, { recursive: true });
  const name = `${prefix}-${Date.now()}.${ext}`;
  await fs.writeFile(
    path.join(dir, name),
    Buffer.from(await file.arrayBuffer())
  );
  return `/uploads/settings/${name}`;
}

/**
 * Revalide tout le site quand les paramètres globaux changent
 * (footer/header lisent getSettings(), donc toutes les pages sont impactées).
 */
function revalidateWholeSite() {
  // `layout` invalide tous les segments enfants
  revalidatePath("/", "layout");
}

// ─── GÉNÉRAL ──────────────────────────────────────
const generalSchema = z.object({
  siteName: z.string().min(2),
  siteShortName: z.string().min(2),
  siteDescription: z.string().optional(),
});

export async function updateGeneralSettings(formData: FormData) {
  const { session } = await requireRole(SUPER_ONLY);
  const userId = (session.user as any)?.id;

  const parsed = generalSchema.parse({
    siteName: formData.get("siteName"),
    siteShortName: formData.get("siteShortName"),
    siteDescription: (formData.get("siteDescription") as string) || "",
  });

  const update: any = {
    siteName: parsed.siteName,
    siteShortName: parsed.siteShortName,
    siteDescription: parsed.siteDescription || null,
    updatedById: userId,
  };

  const logo = formData.get("logo") as File | null;
  if (logo && logo.size > 0) {
    const url = await uploadAsset(logo, "logo");
    if (url) update.logoUrl = url;
  }
  const favicon = formData.get("favicon") as File | null;
  if (favicon && favicon.size > 0) {
    const url = await uploadAsset(favicon, "favicon");
    if (url) update.faviconUrl = url;
  }

  await prisma.siteSettings.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", ...update },
    update,
  });

  revalidateWholeSite();
  revalidatePath("/admin/parametres");
}

// ─── CONTACT ──────────────────────────────────────
export async function updateContactSettings(formData: FormData) {
  const { session } = await requireRole(SUPER_ONLY);
  const userId = (session.user as any)?.id;

  const data = {
    contactEmail: (formData.get("contactEmail") as string) || null,
    contactPhone: (formData.get("contactPhone") as string) || null,
    contactAddress: (formData.get("contactAddress") as string) || null,
    contactCity: (formData.get("contactCity") as string) || null,
    contactHours: (formData.get("contactHours") as string) || null,
    updatedById: userId,
  };

  await prisma.siteSettings.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", ...data },
    update: data,
  });

  revalidatePath("/admin/parametres");
  revalidatePath("/contact");
}

// ─── RÉSEAUX SOCIAUX ──────────────────────────────
const urlField = z
  .string()
  .url("URL invalide")
  .optional()
  .or(z.literal(""));

const socialSchema = z.object({
  facebookUrl: urlField,
  instagramUrl: urlField,
  whatsappUrl: urlField,
  twitterUrl: urlField,
  linkedinUrl: urlField,
  youtubeUrl: urlField,
});

export async function updateSocialSettings(formData: FormData) {
  const { session } = await requireRole(SUPER_ONLY);
  const userId = (session.user as any)?.id;

  const parsed = socialSchema.parse({
    facebookUrl: (formData.get("facebookUrl") as string) || "",
    instagramUrl: (formData.get("instagramUrl") as string) || "",
    whatsappUrl: (formData.get("whatsappUrl") as string) || "",
    twitterUrl: (formData.get("twitterUrl") as string) || "",
    linkedinUrl: (formData.get("linkedinUrl") as string) || "",
    youtubeUrl: (formData.get("youtubeUrl") as string) || "",
  });

  const data = {
    facebookUrl: parsed.facebookUrl || null,
    instagramUrl: parsed.instagramUrl || null,
    whatsappUrl: parsed.whatsappUrl || null,
    twitterUrl: parsed.twitterUrl || null,
    linkedinUrl: parsed.linkedinUrl || null,
    youtubeUrl: parsed.youtubeUrl || null,
    updatedById: userId,
  };

  await prisma.siteSettings.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", ...data },
    update: data,
  });

  revalidateWholeSite();
  revalidatePath("/admin/parametres");
}

// ─── NOTIFICATIONS ────────────────────────────────
export async function updateNotificationSettings(formData: FormData) {
  await requireRole(SUPER_ONLY);
  const enabled = formData.get("bulkEmailsEnabled") === "on";

  await prisma.siteSettings.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", bulkEmailsEnabled: enabled },
    update: { bulkEmailsEnabled: enabled },
  });

  revalidatePath("/admin/parametres");
}

// ─── PAGES DU SITE ────────────────────────────────
const sitePageSchema = z.object({
  title: z.string().min(2, "Titre trop court."),
  content: z.string().min(5, "Contenu trop court."),
});

export async function updateSitePage(formData: FormData) {
  await requireRole(SUPER_ONLY);

  const id = String(formData.get("id"));

  const parsed = sitePageSchema.parse({
    title: formData.get("title"),
    content: formData.get("content"),
  });

  // 🔍 Récupère la page AVANT l'update pour connaître sa `key` (pour la revalidation)
  const current = await prisma.sitePage.findUnique({
    where: { id },
    select: { key: true },
  });
  if (!current) throw new Error("Page introuvable.");

  await prisma.sitePage.update({
    where: { id },
    data: {
      title: parsed.title,
      content: parsed.content,
    },
  });

  // ✅ Revalide la page publique + toutes les pages avec le footer
  revalidatePath(`/pages/${current.key}`);
  revalidateWholeSite();
  revalidatePath("/admin/parametres");
}

// ─── CATÉGORIES ───────────────────────────────────
const categorySchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  color: z.string().optional(),
  displayOrder: z.coerce.number().int().default(0),
});

export async function createCategory(formData: FormData) {
  await requireRole(SUPER_ONLY);

  const parsed = categorySchema.parse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    color: (formData.get("color") as string) || undefined,
    displayOrder: Number(formData.get("displayOrder") ?? 0),
  });

  const exists = await prisma.category.findFirst({
    where: {
      OR: [
        { name: { equals: parsed.name, mode: "insensitive" } },
        { slug: parsed.slug },
      ],
    },
  });
  if (exists) throw new Error("Une catégorie avec ce nom ou slug existe déjà.");

  await prisma.category.create({
    data: {
      name: parsed.name,
      slug: parsed.slug,
      color: parsed.color || null,
      displayOrder: parsed.displayOrder,
    },
  });

  revalidatePath("/admin/parametres");
  revalidatePath("/articles");
}

export async function updateCategory(formData: FormData) {
  await requireRole(SUPER_ONLY);
  const id = String(formData.get("id"));

  const parsed = categorySchema.parse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    color: (formData.get("color") as string) || undefined,
    displayOrder: Number(formData.get("displayOrder") ?? 0),
  });

  // Vérifie l'unicité en excluant la catégorie en cours
  const conflict = await prisma.category.findFirst({
    where: {
      id: { not: id },
      OR: [
        { name: { equals: parsed.name, mode: "insensitive" } },
        { slug: parsed.slug },
      ],
    },
  });
  if (conflict) {
    throw new Error("Une autre catégorie utilise déjà ce nom ou slug.");
  }

  await prisma.category.update({
    where: { id },
    data: {
      name: parsed.name,
      slug: parsed.slug,
      color: parsed.color || null,
      displayOrder: parsed.displayOrder,
    },
  });

  revalidatePath("/admin/parametres");
  revalidatePath("/articles");
}

export async function deleteCategory(id: string) {
  await requireRole(SUPER_ONLY);
  const count = await prisma.article.count({ where: { categoryId: id } });
  if (count > 0) {
    throw new Error(
      `Impossible de supprimer : ${count} article(s) utilisent cette catégorie.`
    );
  }
  await prisma.category.delete({ where: { id } });
  revalidatePath("/admin/parametres");
  revalidatePath("/articles");
}