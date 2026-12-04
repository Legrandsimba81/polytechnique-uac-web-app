"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { uniqueProjectSlug } from "@/lib/slug";
import { after } from "next/server";
import { notifyUsersAboutProject } from "@/lib/notifications";
import { DEPARTMENT_LABEL, PROJECT_TYPE_LABEL } from "@/lib/innovations";
import { destroyCloudinaryAsset, extractPublicId } from "@/lib/cloudinary";
import type { AppRole } from "@/lib/auth-guard";

const STUDENT_ROLES: AppRole[] = ["STUDENT", "ADMIN", "SUPER_ADMIN"];

async function requireStudent() {
  const session = await auth();
  const user = session?.user as any;
  if (!user || !STUDENT_ROLES.includes(user.role)) {
    throw new Error("Accès refusé. Seuls les étudiants peuvent publier.");
  }
  return user;
}

const projectSchema = z.object({
  title: z.string().min(3),
  excerpt: z.string().optional(),
  content: z.string().min(10),
  department: z.enum([
    "GENIE_INFORMATIQUE",
    "ARCHITECTURE",
    "GENIE_CIVIL",
    "GENIE_ELECTRIQUE",
  ]),
  projectType: z.string().min(1),
  tags: z.string().optional(),
  metadata: z.string().optional(),
  githubUrl: z.string().url().optional().or(z.literal("")),
  websiteUrl: z.string().url().optional().or(z.literal("")),
  demoUrl: z.string().url().optional().or(z.literal("")),
  videoUrl: z.string().url().optional().or(z.literal("")),
});

function parseMetadata(raw: string | undefined): Record<string, any> {
  if (!raw) return {};
  try {
    const obj = JSON.parse(raw);
    return Object.fromEntries(
      Object.entries(obj).filter(
        ([, v]) => v !== "" && v !== null && v !== undefined
      )
    );
  } catch {
    return {};
  }
}

function parseTags(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw.split(",").map((t) => t.trim()).filter(Boolean);
}

/**
 * Parse un champ JSON `[{url, publicId}]` (issu du CloudinaryUploader multiple)
 * ou une simple URL string (issu du CloudinaryUploader simple).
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

function parseCoverImage(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Si c'est une URL directe
  if (trimmed.startsWith("http")) return trimmed;
  // Sinon, essai en JSON (au cas où)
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

function parseCollaborators(
  raw: string | null
): { userId: string; roleLabel: string | null }[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed
      .filter(
        (x) =>
          x &&
          typeof x === "object" &&
          typeof x.userId === "string" &&
          x.userId.length > 0
      )
      .map((x) => ({
        userId: x.userId as string,
        roleLabel:
          typeof x.roleLabel === "string" && x.roleLabel.trim()
            ? x.roleLabel.trim()
            : null,
      }))
      .filter((c) => {
        if (seen.has(c.userId)) return false;
        seen.add(c.userId);
        return true;
      });
  } catch {
    return [];
  }
}

/**
 * Filtre : exclut l'auteur lui-même, garde uniquement les users existants,
 * actifs, avec un rôle autorisé (STUDENT | ADMIN | SUPER_ADMIN | FINANCE).
 */
async function filterValidCollaborators(
  raw: { userId: string; roleLabel: string | null }[],
  authorId: string
) {
  const candidates = raw.filter((c) => c.userId !== authorId);
  if (candidates.length === 0) return [];

  const validUsers = await prisma.user.findMany({
    where: {
      id: { in: candidates.map((c) => c.userId) },
      role: { in: ["STUDENT", "ADMIN", "SUPER_ADMIN", "FINANCE"] },
      isActive: true,
    },
    select: { id: true },
  });
  const validIds = new Set(validUsers.map((u) => u.id));
  return candidates.filter((c) => validIds.has(c.userId));
}

/**
 * Notifie les users en arrière-plan, une fois le projet persisté.
 */
function scheduleProjectNotification(
  projectId: string,
  authorId: string,
  authorName: string
) {
  after(async () => {
    try {
      const full = await prisma.project.findUnique({ where: { id: projectId } });
      if (!full) return;

      await notifyUsersAboutProject(
        {
          title: full.title,
          slug: full.slug,
          excerpt: full.excerpt,
          coverImage: full.coverImage,
          departmentLabel: DEPARTMENT_LABEL[full.department],
          projectTypeLabel:
            PROJECT_TYPE_LABEL[full.department]?.[full.projectType] ??
            full.projectType,
          authorName,
        },
        authorId
      );
    } catch (err) {
      console.error("[notify project] échec:", err);
    }
  });
}


export async function createProject(formData: FormData) {
  const user = await requireStudent();

  const parsed = projectSchema.parse({
    title: formData.get("title"),
    excerpt: (formData.get("excerpt") as string) || "",
    content: formData.get("content"),
    department: formData.get("department"),
    projectType: formData.get("projectType"),
    tags: (formData.get("tags") as string) || "",
    metadata: (formData.get("metadata") as string) || "",
    githubUrl: (formData.get("githubUrl") as string) || "",
    websiteUrl: (formData.get("websiteUrl") as string) || "",
    demoUrl: (formData.get("demoUrl") as string) || "",
    videoUrl: (formData.get("videoUrl") as string) || "",
  });

  const slug = await uniqueProjectSlug(parsed.title);

  // ─── Images (URLs Cloudinary) ─────────────────────
  const coverImage = parseCoverImage(formData.get("coverImage") as string | null);
  const secondaryImages = parseUploadedImages(
    formData.get("secondaryImages") as string | null
  );

  const model3d = parseModel3D(formData.get("model3d") as string | null);
const supports3D = ["ARCHITECTURE", "GENIE_CIVIL"].includes(parsed.department);

  const links = {
    github: parsed.githubUrl || null,
    website: parsed.websiteUrl || null,
    demo: parsed.demoUrl || null,
    video: parsed.videoUrl || null,
  };
  const hasLinks = Object.values(links).some((v) => v);

  const collaborators = await filterValidCollaborators(
  parseCollaborators(formData.get("collaborators") as string | null),
  user.id
);

  const project = await prisma.project.create({
    data: {
      slug,
      title: parsed.title,
      excerpt: parsed.excerpt || null,
      content: parsed.content,
      department: parsed.department,
      projectType: parsed.projectType,
      tags: parseTags(parsed.tags),
      metadata: parseMetadata(parsed.metadata),
      links: hasLinks ? links : undefined,
      authorId: user.id,
      status: "PUBLISHED",
      coverImage,
      model3dUrl: supports3D && model3d ? model3d.url : null,
      model3dPublicId: supports3D && model3d ? model3d.publicId : null,
      model3dFormat: supports3D && model3d ? model3d.format : null,
    },
  });

  // Galerie (création en masse)
  if (secondaryImages.length > 0) {
    await prisma.projectImage.createMany({
      data: secondaryImages.map((img, i) => ({
        projectId: project.id,
        url: img.url,
        order: i,
      })),
    });
  }

  if (collaborators.length > 0) {
  await prisma.projectCollaborator.createMany({
    data: collaborators.map((c, i) => ({
      projectId: project.id,
      userId: c.userId,
      roleLabel: c.roleLabel,
      order: i,
    })),
  });
}

  // 📨 Notification email
  if (project.status === "PUBLISHED") {
    scheduleProjectNotification(project.id, user.id, user.name ?? "Étudiant");
  }

  revalidatePath("/innovation");
  revalidatePath("/profil");
  redirect(`/innovation/${slug}`);
}

export async function updateProject(formData: FormData) {
  const user = await requireStudent();
  const id = String(formData.get("id"));

  const project = await prisma.project.findUnique({
    where: { id },
    include: { images: true },
  });
  if (!project) throw new Error("Projet introuvable");
  if (
    project.authorId !== user.id &&
    !["ADMIN", "SUPER_ADMIN"].includes(user.role)
  ) {
    throw new Error("Vous ne pouvez modifier que vos propres projets.");
  }

  const parsed = projectSchema.parse({
    title: formData.get("title"),
    excerpt: (formData.get("excerpt") as string) || "",
    content: formData.get("content"),
    department: formData.get("department"),
    projectType: formData.get("projectType"),
    tags: (formData.get("tags") as string) || "",
    metadata: (formData.get("metadata") as string) || "",
    githubUrl: (formData.get("githubUrl") as string) || "",
    websiteUrl: (formData.get("websiteUrl") as string) || "",
    demoUrl: (formData.get("demoUrl") as string) || "",
    videoUrl: (formData.get("videoUrl") as string) || "",
  });

  const links = {
    github: parsed.githubUrl || null,
    website: parsed.websiteUrl || null,
    demo: parsed.demoUrl || null,
    video: parsed.videoUrl || null,
  };

  // ─── Images (URLs Cloudinary) ─────────────────────
  const newCover = parseCoverImage(formData.get("coverImage") as string | null);
  const newSecondary = parseUploadedImages(
    formData.get("secondaryImages") as string | null
  );

  const newModel3d = parseModel3D(formData.get("model3d") as string | null);
const supports3D = ["ARCHITECTURE", "GENIE_CIVIL"].includes(parsed.department);

  // Détecte l'ancienne couverture si elle a été remplacée
  const oldCover = project.coverImage;
  const coverChanged = oldCover && newCover && oldCover !== newCover;

  // Détecte si l'ancienne maquette est remplacée/supprimée
const oldModel3dPublicId = project.model3dPublicId;
const model3dChanged = oldModel3dPublicId && oldModel3dPublicId !== newModel3d?.publicId;

  await prisma.project.update({
    where: { id },
    data: {
      title: parsed.title,
      excerpt: parsed.excerpt || null,
      content: parsed.content,
      department: parsed.department,
      projectType: parsed.projectType,
      tags: parseTags(parsed.tags),
      metadata: parseMetadata(parsed.metadata),
      links,
      ...(newCover ? { coverImage: newCover } : {}),
      model3dUrl: supports3D && newModel3d ? newModel3d.url : null,
      model3dPublicId: supports3D && newModel3d ? newModel3d.publicId : null,
      model3dFormat: supports3D && newModel3d ? newModel3d.format : null,
    },
  });

  // Détecte les images secondaires supprimées pour les détruire sur Cloudinary
  const keptUrls = new Set(newSecondary.map((i) => i.url));
  const removedImages = project.images.filter((img) => !keptUrls.has(img.url));

  // Remplace la galerie complète
  await prisma.projectImage.deleteMany({ where: { projectId: id } });
  if (newSecondary.length > 0) {
    await prisma.projectImage.createMany({
      data: newSecondary.map((img, i) => ({
        projectId: id,
        url: img.url,
        order: i,
      })),
    });
  }

  const collaborators = await filterValidCollaborators(
  parseCollaborators(formData.get("collaborators") as string | null),
  user.id
);

await prisma.projectCollaborator.deleteMany({ where: { projectId: id } });
if (collaborators.length > 0) {
  await prisma.projectCollaborator.createMany({
    data: collaborators.map((c, i) => ({
      projectId: id,
      userId: c.userId,
      roleLabel: c.roleLabel,
      order: i,
    })),
  });
}

  // Nettoyage Cloudinary (best-effort, en arrière-plan)
  after(async () => {
    // Ancienne couverture remplacée
    if (coverChanged && oldCover) {
      const publicId = extractPublicId(oldCover);
      if (publicId) await destroyCloudinaryAsset(publicId);
    }
    // Images secondaires supprimées
    for (const img of removedImages) {
      const publicId = extractPublicId(img.url);
      if (publicId) await destroyCloudinaryAsset(publicId);
    }
    // Ancienne maquette 3D
    if (model3dChanged && oldModel3dPublicId) {
    await destroyCloudinaryAsset(oldModel3dPublicId);
  }
  });

  revalidatePath("/innovation");
  revalidatePath(`/innovation/${project.slug}`);
  revalidatePath("/profil");
  redirect(`/innovation/${project.slug}`);
}

export async function deleteOwnProject(id: string) {
  const user = await requireStudent();
  const project = await prisma.project.findUnique({
    where: { id },
    include: { images: true },
  });
  if (!project) throw new Error("Projet introuvable");
  if (
    project.authorId !== user.id &&
    !["ADMIN", "SUPER_ADMIN"].includes(user.role)
  ) {
    throw new Error("Vous ne pouvez supprimer que vos propres projets.");
  }

  // Collecte toutes les URLs Cloudinary avant suppression
  const allUrls = [
    project.coverImage,
    ...project.images.map((i) => i.url),
  ].filter(Boolean) as string[];

  // On utilise directement le publicId stocké pour la 3D
const model3dPublicIdToDelete = project.model3dPublicId;

await prisma.project.delete({ where: { id } });

  await prisma.project.delete({ where: { id } });

  // Nettoyage Cloudinary (best-effort, en arrière-plan)
  after(async () => {
    for (const url of allUrls) {
      const publicId = extractPublicId(url);
      if (publicId) await destroyCloudinaryAsset(publicId);
    }
    if (model3dPublicIdToDelete) {
    await destroyCloudinaryAsset(model3dPublicIdToDelete);
  }
  });

  revalidatePath("/innovation");
  revalidatePath("/profil");
  redirect("/profil");
}

// ─── Likes ───────────────────────────────────────
export async function toggleProjectLike(projectId: string, slug: string) {
  const session = await auth();
  const userId = (session?.user as any)?.id;
  if (!userId) redirect("/login");

  const existing = await prisma.projectLike.findUnique({
    where: { projectId_userId: { projectId, userId } },
  });

  if (existing) {
    await prisma.projectLike.delete({ where: { id: existing.id } });
  } else {
    await prisma.projectLike.create({ data: { projectId, userId } });
  }

  revalidatePath(`/innovation/${slug}`);
}

// ─── Commentaires ────────────────────────────────
const commentSchema = z.object({ content: z.string().min(1).max(2000) });

export async function addProjectComment(formData: FormData) {
  const session = await auth();
  const userId = (session?.user as any)?.id;
  if (!userId) redirect("/login");

  const projectId = String(formData.get("projectId"));
  const slug = String(formData.get("slug"));
  const parsed = commentSchema.parse({ content: formData.get("content") });

  await prisma.projectComment.create({
    data: { projectId, authorId: userId, content: parsed.content },
  });
  revalidatePath(`/innovation/${slug}`);
}

export async function deleteProjectComment(formData: FormData) {
  const session = await auth();
  const userId = (session?.user as any)?.id;
  const role = (session?.user as any)?.role;
  const id = String(formData.get("id"));
  const slug = String(formData.get("slug"));

  const comment = await prisma.projectComment.findUnique({ where: { id } });
  if (!comment) return;

  const isAuthor = comment.authorId === userId;
  const isAdmin = role === "ADMIN" || role === "SUPER_ADMIN";
  if (!isAuthor && !isAdmin) return;

  await prisma.projectComment.delete({ where: { id } });
  revalidatePath(`/innovation/${slug}`);
}

function parseModel3D(raw: string | null): {
  url: string;
  publicId: string;
  format: string;
} | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof parsed.url === "string" &&
      parsed.url.length > 0
    ) {
      return {
        url: parsed.url,
        publicId: parsed.publicId ?? "",
        format: parsed.format ?? "glb",
      };
    }
  } catch {
    /* ignore */
  }
  return null;
}

// ─── Collaborateurs : recherche ──────────────────
export async function searchUsersForCollab(query: string) {
  const user = await requireStudent();
  const q = query.trim();
  if (q.length < 2) return [];

  return prisma.user.findMany({
    where: {
      AND: [
        { id: { not: user.id } },
        { role: { in: ["STUDENT", "ADMIN", "SUPER_ADMIN", "FINANCE"] } },
        { isActive: true },
        {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        },
      ],
    },
    select: { id: true, name: true, email: true, image: true, role: true },
    orderBy: { name: "asc" },
    take: 8,
  });
}