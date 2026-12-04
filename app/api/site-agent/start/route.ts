import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOrCreateActiveConversation } from "@/lib/site-agent/conversation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const { conversationId } = await getOrCreateActiveConversation();

    const messages = await prisma.agentMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: "asc" },
      take: 50,
      select: { id: true, role: true, content: true },
    });

    return NextResponse.json({
      conversationId,
      messages: messages.map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    });
  } catch (err) {
    console.error("[site-agent/start]", err);
    return NextResponse.json(
      { error: "Erreur serveur." },
      { status: 500 }
    );
  }
}