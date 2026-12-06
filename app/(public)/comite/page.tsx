import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ROLE_LABEL, memberSortKey } from "@/lib/committee";
import { Mail, Phone, MessageCircle, Archive } from "lucide-react";

export const metadata = { title: "Le Comité" };
export const dynamic = "force-dynamic";

export default async function ComitePage() {
  const active = await prisma.committee.findFirst({
    where: { status: "ACTIVE" },
    include: {
      ministries: {
        orderBy: { displayOrder: "asc" },
        include: {
          members: {
            orderBy: [{ role: "asc" }, { fullName: "asc" }],
          },
        },
      },
      members: { where: { ministryId: null } },
    },
  });

  const archived = await prisma.committee.findMany({
    where: { status: "ARCHIVED" },
    orderBy: { year: "desc" },
    include: { _count: { select: { members: true } } },
  });

  if (!active) {
    return (
      <div className="container py-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold">Le Comité</h1>
          <Button asChild variant="outline" size="sm">
            <Link href="/archives?section=comites">
              <Archive className="h-4 w-4 mr-1" />
              Archives
            </Link>
          </Button>
        </div>
        <p className="text-muted-foreground">
          Aucun comité actif pour le moment.
        </p>
      </div>
    );
  }

  const topMembers = [...active.members].sort(
    (a, b) =>
      memberSortKey(a as any)[0] - memberSortKey(b as any)[0] ||
      a.fullName.localeCompare(b.fullName)
  );

  return (
    <div className="container py-12 space-y-12">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Le Comité des Étudiants</h1>
          <p className="text-muted-foreground mt-1">
            {active.name} · Mandat {active.year}
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/archives?section=comites">
            <Archive className="h-4 w-4 mr-1" />
            Voir les archives
          </Link>
        </Button>
      </div>

      {/* Bureau */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold">Bureau exécutif</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topMembers.map((m) => (
            <MemberCard key={m.id} member={m} />
          ))}
        </div>
      </section>

      {/* Ministères */}
      <section className="space-y-8">
        <h2 className="text-2xl font-semibold">Ministères</h2>
        {active.ministries.map((ministry) => {
          const sorted = [...ministry.members].sort((a, b) => {
            const ministres = a.role === "MINISTRE" ? 0 : 1;
            const ministresB = b.role === "MINISTRE" ? 0 : 1;
            return ministres - ministresB || a.fullName.localeCompare(b.fullName);
          });
          if (sorted.length === 0) return null;

          return (
            <div key={ministry.id} className="space-y-3">
              <h3 className="text-lg font-semibold text-primary">
                {ministry.name}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {sorted.map((m) => (
                  <MemberCard key={m.id} member={m} compact />
                ))}
              </div>
            </div>
          );
        })}
      </section>

      {/* Aperçu archives */}
      {archived.length > 0 && (
        <section className="space-y-4 pt-8 border-t">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-semibold">Anciens comités</h2>
            <Button asChild variant="link" size="sm">
              <Link href="/archives?section=comites">
                Voir toutes les archives
              </Link>
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {archived.slice(0, 3).map((c) => (
              <Link
                key={c.id}
                href={`/archives/comites/${c.id}`}
                className="rounded-lg border bg-card p-4 hover:bg-accent transition"
              >
                <p className="font-medium">{c.name}</p>
                <p className="text-sm text-muted-foreground">
                  Mandat {c.year} · {c._count.members} membres
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function MemberCard({
  member,
  compact = false,
}: {
  member: {
    id: string;
    fullName: string;
    role: string;
    roleLabel: string | null;
    photoUrl: string | null;
    email: string | null;
    phone: string | null;
    whatsapp: string | null;
    bio: string | null;
  };
  compact?: boolean;
}) {
  return (
    <div className="group rounded-lg border bg-card p-4 flex gap-3 items-start hover:border-primary/40 hover:shadow-sm transition">
      <Link href={`/comite/${member.id}`} className="shrink-0">
        <Avatar
          name={member.fullName}
          src={member.photoUrl}
          size={compact ? 48 : 64}
        />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/comite/${member.id}`} className="block">
          <p className="font-semibold group-hover:text-primary transition-colors truncate">
            {member.fullName}
          </p>
          <Badge variant="secondary" className="mt-1 text-xs">
            {member.roleLabel ?? ROLE_LABEL[member.role]}
          </Badge>
          {member.bio && (
            <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
              {member.bio}
            </p>
          )}
        </Link>
        <div className="mt-2 flex flex-wrap gap-2 text-xs">
          {member.email && (
            <a
              href={`mailto:${member.email}`}
              className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary"
            >
              <Mail className="h-3 w-3" /> Email
            </a>
          )}
          {member.phone && (
            <a
              href={`tel:${member.phone}`}
              className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary"
            >
              <Phone className="h-3 w-3" /> Appeler
            </a>
          )}
          {member.whatsapp && (
            <a
              href={`https://wa.me/${member.whatsapp.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-muted-foreground hover:text-emerald-500"
            >
              <MessageCircle className="h-3 w-3" /> WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
}