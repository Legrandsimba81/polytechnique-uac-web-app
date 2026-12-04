import { streamText } from "ai";
import { google } from "@ai-sdk/google";
import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { isAiEnabled, checkAiRateLimit, getGeminiModel } from "@/lib/ai/guard";
import { SYSTEM_PROMPT } from "@/lib/site-agent/system-prompt";
import { createTools } from "@/lib/site-agent/tools";
import {
  canAccessConversation,
  readVisitorToken,
} from "@/lib/site-agent/conversation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const bodySchema = z.object({
  messages: z.array(
    z.object({
      role: z.enum(["user", "assistant", "system"]),
      content: z.string().max(4000),
    })
  ),
  conversationId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  // ── IA activée ? ──
  if (!isAiEnabled()) {
    return new Response(
      JSON.stringify({ error: "L'assistance IA n'est pas activée." }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  const session = await auth();
  const userId = (session?.user as any)?.id as string | undefined;
  const role = (session?.user as any)?.role as string | undefined;

  // ── Rate limit ──
  const visitorToken = !userId ? await readVisitorToken() : undefined;
  const rateKey = userId ? `user:${userId}` : `visitor:${visitorToken ?? "anon"}`;
  if (!checkAiRateLimit(rateKey, 30)) {
    return new Response(
      JSON.stringify({ error: "Limite quotidienne atteinte. Réessayez demain." }),
      { status: 429, headers: { "Content-Type": "application/json" } }
    );
  }

  // ── Validation ──
  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return new Response(JSON.stringify({ error: "Requête invalide." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
  const { messages, conversationId } = parsed.data;

  // ── Autorisation ──
  const ok = await canAccessConversation(conversationId, userId, visitorToken);
  if (!ok) {
    return new Response(JSON.stringify({ error: "Accès refusé." }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }

  // ── Sauvegarde du message user ──
  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  if (lastUser && lastUser.content.trim()) {
    const conv = await prisma.agentConversation.findUnique({
      where: { id: conversationId },
      select: { title: true },
    });

    await prisma.agentMessage.create({
      data: {
        conversationId,
        role: "user",
        content: lastUser.content.slice(0, 4000),
      },
    });

    await prisma.agentConversation.update({
      where: { id: conversationId },
      data: {
        title: conv?.title ?? lastUser.content.slice(0, 80),
        messageCount: { increment: 1 },
        lastMessageAt: new Date(),
      },
    });
  }

  // ── Génération ──
  const tools = createTools({ userId, role });
  const sanitized = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role, content: m.content }));

  const toolsUsed: Array<{ name: string; args: any }> = [];
  const modelId = getGeminiModel();

  console.log("[site-agent] Using model:", modelId);

  const result = streamText({
    model: google(modelId),
    system: SYSTEM_PROMPT,
    messages: sanitized,
    tools,
    maxSteps: 4,

    onStepFinish: ({ toolCalls }) => {
      if (toolCalls && toolCalls.length > 0) {
        for (const tc of toolCalls) {
          toolsUsed.push({ name: tc.toolName, args: tc.args });
        }
      }
    },

    onFinish: async ({ text, finishReason }) => {
      // Ne persiste que le step final avec texte
      if (finishReason === "tool-calls") return;
      if (!text || !text.trim()) return;

      try {
        await prisma.agentMessage.create({
          data: {
            conversationId,
            role: "assistant",
            content: text.slice(0, 8000),
            toolCalls:
              toolsUsed.length > 0 ? (toolsUsed as any) : null,
          },
        });
        await prisma.agentConversation.update({
          where: { id: conversationId },
          data: {
            messageCount: { increment: 1 },
            lastMessageAt: new Date(),
          },
        });
      } catch (err) {
        console.error("[site-agent onFinish]", err);
      }
    },
  });

  // ✅ Traduit les erreurs Google en messages clairs pour le client
  return result.toDataStreamResponse({
    getErrorMessage(error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.error("[site-agent stream error]", msg);

      // Détection des cas connus
      if (
        msg.includes("API key not valid") ||
        msg.includes("API_KEY_INVALID") ||
        msg.includes("invalid API key")
      ) {
        return "Clé API Gemini invalide. Contactez l'administrateur.";
      }
      if (
        msg.includes("is not found") ||
        msg.includes("not supported") ||
        msg.includes("does not exist")
      ) {
        return "Modèle IA indisponible. Contactez l'administrateur.";
      }
      if (
        msg.includes("quota") ||
        msg.includes("rate limit") ||
        msg.includes("RESOURCE_EXHAUSTED")
      ) {
        return "Quota IA temporairement atteint. Réessayez dans une minute.";
      }
      if (msg.includes("safety") || msg.includes("blocked")) {
        return "Votre message a été bloqué par les filtres de sécurité. Reformulez.";
      }
      if (msg.includes("fetch failed") || msg.includes("ENOTFOUND")) {
        return "Serveur IA injoignable. Vérifiez la connexion serveur.";
      }

      return "Erreur IA temporaire. Réessayez.";
    },
  });
}