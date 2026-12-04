import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, User, Ghost, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminAgentConversationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const conversation = await prisma.agentConversation.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true } },
      messages: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!conversation) notFound();

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link href="/admin/agent-conversations">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold truncate">
            {conversation.title ?? "Conversation"}
          </h1>
          <p className="text-xs text-muted-foreground flex items-center gap-2">
            {conversation.user ? (
              <>
                <User className="h-3 w-3" />
                {conversation.user.name}
                {conversation.user.email && (
                  <span className="opacity-60">· {conversation.user.email}</span>
                )}
              </>
            ) : (
              <>
                <Ghost className="h-3 w-3" /> Visiteur anonyme
              </>
            )}
            <span>· {conversation.messages.length} messages</span>
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {conversation.messages.map((m) => (
          <div
            key={m.id}
            className={cn(
              "flex",
              m.role === "user" ? "justify-end" : "justify-start"
            )}
          >
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-4 py-2 text-sm whitespace-pre-wrap",
                m.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted"
              )}
            >
              {m.content}
              {m.toolCalls && Array.isArray(m.toolCalls) && (
                <details className="mt-2 text-[10px] opacity-70">
                  <summary className="cursor-pointer inline-flex items-center gap-1">
                    <Wrench className="h-3 w-3" />
                    Tools appelés ({(m.toolCalls as any[]).length})
                  </summary>
                  <pre className="mt-1 overflow-x-auto">
                    {JSON.stringify(m.toolCalls, null, 2)}
                  </pre>
                </details>
              )}
              <div
                className={cn(
                  "mt-1 text-[10px] opacity-60",
                  m.role === "user" ? "text-right" : "text-left"
                )}
              >
                {m.createdAt.toLocaleString("fr-FR")}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}