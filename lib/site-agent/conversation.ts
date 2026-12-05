import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { randomUUID } from "crypto";

const COOKIE_NAME = "poly-agent-token";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 an
const ACTIVE_WINDOW_MS = 24 * 60 * 60 * 1000; // 24h

export async function getOrCreateVisitorToken(): Promise<string> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(COOKIE_NAME)?.value;
  if (existing) return existing;
  const token = randomUUID();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
  return token;
}

export async function readVisitorToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(COOKIE_NAME)?.value;
}

export async function getOrCreateActiveConversation(options?: {
  forceNew?: boolean;
}) {
  const session = await auth();
  const userId = (session?.user as any)?.id as string | undefined;

  let visitorToken: string | undefined;
  if (!userId) {
    visitorToken = await getOrCreateVisitorToken();
  }

  const ownerWhere = userId ? { userId } : { visitorToken, userId: null };

  if (options?.forceNew) {
    await prisma.agentConversation.updateMany({
      where: { status: "ACTIVE", ...ownerWhere },
      data: { status: "ARCHIVED" },
    });

    const created = await prisma.agentConversation.create({
      data: {
        userId: userId ?? null,
        visitorToken: visitorToken ?? null,
        status: "ACTIVE",
      },
    });

    return { conversationId: created.id, visitorToken, userId };
  }

  const since = new Date(Date.now() - ACTIVE_WINDOW_MS);

  const existing = await prisma.agentConversation.findFirst({
    where: {
      status: "ACTIVE",
      lastMessageAt: { gte: since },
      ...ownerWhere,
    },
    orderBy: { lastMessageAt: "desc" },
  });

  if (existing) {
    return { conversationId: existing.id, visitorToken, userId };
  }

  const created = await prisma.agentConversation.create({
    data: {
      userId: userId ?? null,
      visitorToken: visitorToken ?? null,
      status: "ACTIVE",
    },
  });

  return { conversationId: created.id, visitorToken, userId };
}

export async function canAccessConversation(
  conversationId: string,
  userId?: string,
  visitorToken?: string
): Promise<boolean> {
  const conv = await prisma.agentConversation.findUnique({
    where: { id: conversationId },
    select: { userId: true, visitorToken: true },
  });
  if (!conv) return false;

  if (userId && conv.userId === userId) return true;
  if (!conv.userId && visitorToken && conv.visitorToken === visitorToken)
    return true;

  return false;
}