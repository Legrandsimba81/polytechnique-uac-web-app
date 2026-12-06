"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { promises as fs } from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";

const SUPER_ONLY: any = ["SUPER_ADMIN"];

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "image/x-icon": "ico",
};

async function uploadAsset(file: File, prefix: string): Promise<string | null> {
  if (!file || file.size === 0) return null;

  const ext = MIME_TO_EXT[file.type];
  if (!ext) {
    throw new Error("Format non supporté (JPG, PNG, WebP, SVG ou ICO uniquement).");
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error("Fichier trop volumineux (2 Mo max).");
  }

  const dir = path.join(process.cwd(), "public", "uploads", "settings");
  await fs.mkdir(dir, { recursive: true });
  const name = `${prefix}-${Date.now()}.${ext}`;
  await fs.writeFile(
    path.join(dir, name),
    Buffer.from(await file.arrayBuffer())
  );
  return `/uploads/settings/${name}`;
}

function formatZodError(err: unknown): never {
  if (err instanceof z.ZodError) {
    const firstIssue = err.issues[0];
    throw new Error(firstIssue?.message || "Données du formulaire invalides.");
  }
  throw err;
}

/**
 * Revalide tout le site quand les paramètres globaux changent
 * (footer/header lisent getSettings(), donc toutes les pages sont impactées).
 */
function revalidateWholeSite() {
  revalidatePath("/", "layout");
}

// ─── GÉNÉRAL ──────────────────────────────────────
const generalSchema = z.object({
  siteName: z.string().trim().min(2, "Le nom du site doit contenir au moins 2 caractères."),
  siteShortName: z
    .string()
    .trim()
    .min(2, "Le nom court doit contenir au moins 2 caractères."),
  siteDescription: z.string().trim().optional(),
});

export async function updateGeneralSettings(formData: FormData) {
  const { session } = await requireRole(SUPER_ONLY);
  const userId = (session.user as any)?.id;

  let parsed;
  try {
    parsed = generalSchema.parse({
      siteName: formData.get("siteName"),
      siteShortName: formData.get("siteShortName"),
      siteDescription: (formData.get("siteDescription") as string) || "",
    });
  } catch (err) {
    formatZodError(err);
  }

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
const cleanOptionalText = (val: FormDataEntryValue | null) => {
  const str = String(val ?? "").trim();
  return str.length > 0 ? str : null;
};

export async function updateContactSettings(formData: FormData) {
  const { session } = await requireRole(SUPER_ONLY);
  const userId = (session.user as any)?.id;

  const data = {
    contactEmail: cleanOptionalText(formData.get("contactEmail")),
    contactPhone: cleanOptionalText(formData.get("contactPhone")),
    contactAddress: cleanOptionalText(formData.get("contactAddress")),
    contactCity: cleanOptionalText(formData.get("contactCity")),
    contactHours: cleanOptionalText(formData.get("contactHours")),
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
  .trim()
  .url("URL invalide (doit commencer par http:// ou https://).")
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

  let parsed;
  try {
    parsed = socialSchema.parse({
      facebookUrl: String(formData.get("facebookUrl") ?? ""),
      instagramUrl: String(formData.get("instagramUrl") ?? ""),
      whatsappUrl: String(formData.get("whatsappUrl") ?? ""),
      twitterUrl: String(formData.get("twitterUrl") ?? ""),
      linkedinUrl: String(formData.get("linkedinUrl") ?? ""),
      youtubeUrl: String(formData.get("youtubeUrl") ?? ""),
    });
  } catch (err) {
    formatZodError(err);
  }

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
  title: z.string().trim().min(2, "Le titre doit contenir au moins 2 caractères."),
  content: z.string().trim().min(1, "Le contenu ne peut pas être vide."),
});

export async function updateSitePage(formData: FormData) {
  await requireRole(SUPER_ONLY);

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    throw new Error("Identifiant de page manquant.");
  }

  let parsed;
  try {
    parsed = sitePageSchema.parse({
      title: formData.get("title"),
      content: formData.get("content"),
    });
  } catch (err) {
    formatZodError(err);
  }

  const current = await prisma.sitePage.findUnique({
    where: { id },
    select: { key: true },
  });
  if (!current) {
    throw new Error("Page introuvable.");
  }

  await prisma.sitePage.update({
    where: { id },
    data: {
      title: parsed.title,
      content: parsed.content,
    },
  });

  revalidatePath(`/pages/${current.key}`);
  revalidateWholeSite();
  revalidatePath("/admin/parametres");
}

// ─── CATÉGORIES ───────────────────────────────────
const categorySchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères."),
  slug: z
    .string()
    .trim()
    .min(2, "Le slug doit contenir au moins 2 caractères.")
    .transform((val) => val.toLowerCase()),
  color: z.string().trim().optional(),
  displayOrder: z.coerce.number().int().default(0),
});

export async function createCategory(formData: FormData) {
  await requireRole(SUPER_ONLY);

  let parsed;
  try {
    parsed = categorySchema.parse({
      name: formData.get("name"),
      slug: formData.get("slug"),
      color: (formData.get("color") as string) || undefined,
      displayOrder: formData.get("displayOrder") || 0,
    });
  } catch (err) {
    formatZodError(err);
  }

  const exists = await prisma.category.findFirst({
    where: {
      OR: [
        { name: { equals: parsed.name, mode: "insensitive" } },
        { slug: { equals: parsed.slug, mode: "insensitive" } },
      ],
    },
  });
  if (exists) {
    throw new Error("Une catégorie avec ce nom ou slug existe déjà.");
  }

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

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    throw new Error("Identifiant de catégorie manquant.");
  }

  let parsed;
  try {
    parsed = categorySchema.parse({
      name: formData.get("name"),
      slug: formData.get("slug"),
      color: (formData.get("color") as string) || undefined,
      displayOrder: formData.get("displayOrder") || 0,
    });
  } catch (err) {
    formatZodError(err);
  }

  const current = await prisma.category.findUnique({ where: { id } });
  if (!current) {
    throw new Error("Catégorie introuvable.");
  }

  const conflict = await prisma.category.findFirst({
    where: {
      id: { not: id },
      OR: [
        { name: { equals: parsed.name, mode: "insensitive" } },
        { slug: { equals: parsed.slug, mode: "insensitive" } },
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

  if (!id) {
    throw new Error("Identifiant de catégorie manquant.");
  }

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