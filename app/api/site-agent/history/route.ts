import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { readVisitorToken } from "@/lib/site-agent/conversation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    const userId = (session?.user as any)?.id as string | undefined;
    const visitorToken = !userId ? await readVisitorToken() : undefined;

    if (!userId && !visitorToken) {
      return NextResponse.json({ conversations: [] });
    }

    const conversations = await prisma.agentConversation.findMany({
      where: userId
        ? { userId }
        : { userId: null, visitorToken },
      orderBy: { lastMessageAt: "desc" },
      take: 20,
      select: {
        id: true,
        title: true,
        lastMessageAt: true,
        messageCount: true,
        status: true,
      },
    });

    return NextResponse.json({
      conversations: conversations.map((c) => ({
        id: c.id,
        title: c.title,
        lastMessageAt: c.lastMessageAt.toISOString(),
        messageCount: c.messageCount,
        status: c.status,
      })),
    });
  } catch (err) {
    console.error("[site-agent/history]", err);
    return NextResponse.json(
      { error: "Erreur serveur." },
      { status: 500 }
    );
  }
}