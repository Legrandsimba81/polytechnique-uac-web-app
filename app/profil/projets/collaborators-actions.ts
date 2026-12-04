"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const ALLOWED_ROLES = ["STUDENT", "ADMIN", "SUPER_ADMIN", "FINANCE"] as const;
const MAX_RESULTS = 8;

export type CollabSearchResult = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  role: string;
  portfolioSlug: string | null;
};

export async function searchUsersForCollab(
  query: string,
  excludeIds: string[] = []
): Promise<CollabSearchResult[]> {
  const session = await auth();
  const currentUserId = (session?.user as any)?.id;
  if (!currentUserId) return [];

  const q = query.trim();
  if (q.length < 2) return [];

  const exclude = new Set<string>([currentUserId, ...excludeIds]);

  const users = await prisma.user.findMany({
    where: {
      id: { notIn: Array.from(exclude) },
      role: { in: [...ALLOWED_ROLES] },
      isActive: true,
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ],
    },
    take: MAX_RESULTS,
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      portfolio: { select: { slug: true } },
    },
  });

  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    image: u.image,
    role: u.role,
    portfolioSlug: u.portfolio?.slug ?? null,
  }));
}

// Validation serveur d'une liste d'IDs de collaborateurs
export async function validateCollaboratorIds(ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const users = await prisma.user.findMany({
    where: {
      id: { in: ids },
      role: { in: [...ALLOWED_ROLES] },
      isActive: true,
    },
    select: { id: true },
  });
  return new Set(users.map((u) => u.id));
}