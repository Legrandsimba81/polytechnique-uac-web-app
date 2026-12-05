import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import {
  getOrCreateActiveConversation,
  canAccessConversation,
  readVisitorToken,
} from "@/lib/site-agent/conversation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/site-agent/start
 *  - Sans query : crée/récupère la conversation active (démarrage)
 *  - Avec ?conversationId=xxx : charge une conversation spécifique
 */
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const requestedId = url.searchParams.get("conversationId");

    const session = await auth();
    const userId = (session?.user as any)?.id as string | undefined;

    let conversationId: string;

    if (requestedId) {
      const visitorToken = !userId ? await readVisitorToken() : undefined;
      const ok = await canAccessConversation(
        requestedId,
        userId,
        visitorToken
      );
      if (!ok) {
        return NextResponse.json(
          { error: "Accès refusé." },
          { status: 403 }
        );
      }
      conversationId = requestedId;
    } else {
      const result = await getOrCreateActiveConversation();
      conversationId = result.conversationId;
    }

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
        parts: [{ type: "text", text: m.content }],
      })),
    });
  } catch (err) {
    console.error("[site-agent/start GET]", err);
    return NextResponse.json(
      { error: "Erreur serveur." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/site-agent/start
 *  - Crée/récupère la conversation active ou force une nouvelle discussion ({ forceNew: true })
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const forceNew = Boolean(body?.forceNew);

    const { conversationId } = await getOrCreateActiveConversation({ forceNew });

    const messages = forceNew
      ? []
      : await prisma.agentMessage.findMany({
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
        parts: [{ type: "text", text: m.content }],
      })),
    });
  } catch (err) {
    console.error("[site-agent/start POST]", err);
    return NextResponse.json(
      { error: "Erreur serveur." },
      { status: 500 }
    );
  }
}