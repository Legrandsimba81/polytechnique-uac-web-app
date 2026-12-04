import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, User, Ghost } from "lucide-react";

export const metadata = { title: "Conversations — Assistant" };
export const dynamic = "force-dynamic";

export default async function AdminAgentConversationsPage() {
  const conversations = await prisma.agentConversation.findMany({
    orderBy: { lastMessageAt: "desc" },
    take: 100,
    include: {
      user: { select: { name: true, email: true } },
      _count: { select: { messages: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Conversations de l&apos;assistant
        </h1>
        <p className="text-sm text-muted-foreground">
          Historique des échanges avec Assistant Poly (utilisateurs et visiteurs).
        </p>
      </div>

      {conversations.length === 0 && (
        <div className="rounded-xl border p-12 text-center">
          <p className="text-muted-foreground">Aucune conversation pour le moment.</p>
        </div>
      )}

      <div className="space-y-2">
        {conversations.map((c) => (
          <Link
            key={c.id}
            href={`/admin/agent-conversations/${c.id}`}
            className="flex items-start gap-3 rounded-lg border bg-card p-3 hover:bg-accent transition"
          >
            <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              {c.user ? (
                <User className="h-4 w-4 text-primary" />
              ) : (
                <Ghost className="h-4 w-4 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-medium text-sm truncate">
                  {c.user?.name ?? "Visiteur anonyme"}
                </p>
                {c.user?.email && (
                  <span className="text-xs text-muted-foreground">
                    {c.user.email}
                  </span>
                )}
                <Badge variant="outline" className="text-[10px]">
                  {c._count.messages} messages
                </Badge>
                {c.status === "ARCHIVED" && (
                  <Badge variant="secondary" className="text-[10px]">
                    Archivée
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground line-clamp-1 mt-0.5">
                {c.title ?? "(sans titre)"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Dernière activité :{" "}
                {c.lastMessageAt.toLocaleString("fr-FR")}
              </p>
            </div>
            <MessageCircle className="h-4 w-4 text-muted-foreground shrink-0" />
          </Link>
        ))}
      </div>
    </div>
  );
}