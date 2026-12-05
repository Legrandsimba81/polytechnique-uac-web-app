// app/actions/articles.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { slugify } from "@/lib/slug";
import { after } from "next/server";
import { notifyUsersAboutArticle } from "@/lib/notifications";
import { destroyCloudinaryAsset, extractPublicId } from "@/lib/cloudinary";

import type { AppRole } from "@/lib/auth-guard";

const ROLES: AppRole[] = ["ADMIN", "SUPER_ADMIN"];

const articleSchema = z.object({
  title: z.string().min(3),
  slug: z.string().min(3),
  excerpt: z.string().optional(),
  content: z.string().min(10),
  categoryId: z.string().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
});

// ─── Helpers images ──────────────────────────────────────────────
/**
 * Extrait une URL d'image de couverture depuis un champ FormData.
 * Accepte :
 *   - une URL directe ("https://...")
 *   - une chaîne JSON `{ url, publicId }`
 *   - une chaîne vide / null → retourne null
 */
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
    // ignore
  }
  return null;
}

/**
 * Extrait un tableau d'images secondaires depuis un champ FormData.
 * Le client envoie `JSON.stringify([{ url, publicId }, ...])`.
 */
function parseUploadedImages(
  raw: string | null
): { url: string; publicId?: string }[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x) =>
        x &&
        typeof x === "object" &&
        typeof x.url === "string" &&
        x.url.length > 0
    );
  } catch {
    return [];
  }
}

// ─── Notification différée ───────────────────────────────────────
function scheduleArticleNotification(articleId: string, excludeUserId: string) {
  after(async () => {
    try {
      const full = await prisma.article.findUnique({
        where: { id: articleId },
        include: {
          category: true,
          author: { select: { name: true } },
        },
      });
      if (!full) return;

      await notifyUsersAboutArticle(
        {
          title: full.title,
          slug: full.slug,
          excerpt: full.excerpt,
          coverImage: full.coverImage,
          categoryName: full.category?.name ?? null,
          authorName: full.author.name ?? "Comité",
        },
        excludeUserId
      );
    } catch (err) {
      console.error("[notify article] échec:", err);
    }
  });
}

// ─── CREATE ──────────────────────────────────────────────────────
export async function createArticle(formData: FormData) {
  const { session } = await requireRole(ROLES);
  const userId = (session.user as any).id;

  const parsed = articleSchema.parse({
    title: formData.get("title"),
    slug: formData.get("slug") || slugify(String(formData.get("title"))),
    excerpt: (formData.get("excerpt") as string) || "",
    content: formData.get("content"),
    categoryId: (formData.get("categoryId") as string) || undefined,
    status: formData.get("status"),
  });

  const exists = await prisma.article.findUnique({
    where: { slug: parsed.slug },
  });
  if (exists) throw new Error(`Le slug "${parsed.slug}" est déjà utilisé.`);

  const coverImage = parseCoverImage(formData.get("coverImage") as string | null);
  const secondaryImages = parseUploadedImages(
    formData.get("secondaryImages") as string | null
  );

  const article = await prisma.article.create({
    data: {
      title: parsed.title,
      slug: parsed.slug,
      excerpt: parsed.excerpt || null,
      content: parsed.content,
      categoryId: parsed.categoryId || null,
      status: parsed.status as any,
      publishedAt: parsed.status === "PUBLISHED" ? new Date() : null,
      authorId: userId,
      coverImage,
    },
  });

  if (secondaryImages.length > 0) {
    await prisma.articleImage.createMany({
      data: secondaryImages.map((img, i) => ({
        articleId: article.id,
        url: img.url,
        order: i,
      })),
    });
  }

  if (parsed.status === "PUBLISHED") {
    scheduleArticleNotification(article.id, userId);
  }

  revalidatePath("/admin/articles");
  revalidatePath("/articles");
  redirect("/admin/articles");
}

// ─── UPDATE ──────────────────────────────────────────────────────
export async function updateArticle(formData: FormData) {
  const { session } = await requireRole(ROLES);
  const userId = (session.user as any)?.id;

  const id = String(formData.get("id"));

  const parsed = articleSchema.parse({
    title: formData.get("title"),
    slug: formData.get("slug"),
    excerpt: (formData.get("excerpt") as string) || "",
    content: formData.get("content"),
    categoryId: (formData.get("categoryId") as string) || undefined,
    status: formData.get("status"),
  });

  const current = await prisma.article.findUnique({
    where: { id },
    include: { secondaryImages: true },
  });
  if (!current) throw new Error("Article introuvable");

  const justPublished =
    parsed.status === "PUBLISHED" && current.status !== "PUBLISHED";

  const newCover = parseCoverImage(formData.get("coverImage") as string | null);
  const newSecondary = parseUploadedImages(
    formData.get("secondaryImages") as string | null
  );

  // ✅ La cover peut être : conservée, remplacée ou supprimée (newCover === null)
  const coverWillBeRemoved = !!current.coverImage && newCover === null;
  const coverWillBeReplaced =
    !!current.coverImage && newCover !== null && current.coverImage !== newCover;
  const coverNeedsCleanup = coverWillBeRemoved || coverWillBeReplaced;

  await prisma.article.update({
    where: { id },
    data: {
      title: parsed.title,
      slug: parsed.slug,
      excerpt: parsed.excerpt || null,
      content: parsed.content,
      categoryId: parsed.categoryId || null,
      status: parsed.status as any,
      publishedAt:
        parsed.status === "PUBLISHED" && !current.publishedAt
          ? new Date()
          : current.publishedAt,
      coverImage: newCover, // ✅ null si retirée, URL si fournie/conservée
    },
  });

  // Détection des images secondaires supprimées
  const keptUrls = new Set(newSecondary.map((i) => i.url));
  const removedImages = current.secondaryImages.filter(
    (img) => !keptUrls.has(img.url)
  );

  // Remplace complètement la galerie
  await prisma.articleImage.deleteMany({ where: { articleId: id } });
  if (newSecondary.length > 0) {
    await prisma.articleImage.createMany({
      data: newSecondary.map((img, i) => ({
        articleId: id,
        url: img.url,
        order: i,
      })),
    });
  }

  // Nettoyage Cloudinary en arrière-plan
  after(async () => {
    if (coverNeedsCleanup && current.coverImage) {
      const publicId = extractPublicId(current.coverImage);
      if (publicId) await destroyCloudinaryAsset(publicId);
    }
    for (const img of removedImages) {
      const publicId = extractPublicId(img.url);
      if (publicId) await destroyCloudinaryAsset(publicId);
    }
  });

  if (justPublished && userId) {
    scheduleArticleNotification(id, userId);
  }

  revalidatePath("/admin/articles");
  revalidatePath(`/articles/${parsed.slug}`);
  revalidatePath("/articles");
  redirect("/admin/articles");
}

// ─── DELETE ARTICLE ──────────────────────────────────────────────
export async function deleteArticle(id: string) {
  await requireRole(ROLES);

  const article = await prisma.article.findUnique({
    where: { id },
    include: { secondaryImages: true },
  });
  if (!article) throw new Error("Article introuvable");

  const allUrls = [
    article.coverImage,
    ...article.secondaryImages.map((i) => i.url),
  ].filter(Boolean) as string[];

  await prisma.article.delete({ where: { id } });

  after(async () => {
    for (const url of allUrls) {
      const publicId = extractPublicId(url);
      if (publicId) await destroyCloudinaryAsset(publicId);
    }
  });

  revalidatePath("/admin/articles");
  revalidatePath("/articles");
  redirect("/admin/articles");
}

// ─── DELETE IMAGE UNIQUE ─────────────────────────────────────────
export async function deleteArticleImage(imageId: string, articleId: string) {
  await requireRole(ROLES);

  const image = await prisma.articleImage.findUnique({ where: { id: imageId } });
  if (!image) return;

  await prisma.articleImage.delete({ where: { id: imageId } });

  after(async () => {
    const publicId = extractPublicId(image.url);
    if (publicId) await destroyCloudinaryAsset(publicId);
  });

  revalidatePath(`/admin/articles/${articleId}/edit`);
}