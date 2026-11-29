import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Mail, Phone, MessageCircle } from "lucide-react";
import { ROLE_LABEL, memberSortKey } from "@/lib/committee";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const c = await prisma.committee.findUnique({
    where: { id },
    select: { name: true, year: true },
  });
  return {
    title: c ? `${c.name} (${c.year}) — Archives` : "Comité introuvable",
  };
}

export default async function ArchiveCommitteePublicPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const committee = await prisma.committee.findUnique({
    where: { id },
    include: {
      ministries: {
        orderBy: { displayOrder: "asc" },
        include: { members: true },
      },
      members: { where: { ministryId: null } },
    },
  });

  if (!committee) notFound();
  if (committee.status !== "ARCHIVED") notFound();

  const topMembers = [...committee.members].sort(
    (a, b) =>
      memberSortKey(a)[0] - memberSortKey(b)[0] ||
      memberSortKey(a)[1] - memberSortKey(b)[1] ||
      a.fullName.localeCompare(b.fullName)
  );

  return (
    <div className="container py-12 space-y-8">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-3">
          <Link href="/archives?section=comites">
            <ArrowLeft className="h-3.5 w-3.5 mr-1" />
            Retour aux archives
          </Link>
        </Button>
        <h1 className="text-3xl font-bold flex items-center gap-2 flex-wrap">
          {committee.name}
          <Badge variant="secondary">Archivé</Badge>
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Mandat {committee.year}
          {committee.archivedAt &&
            ` · archivé le ${committee.archivedAt.toLocaleDateString("fr-FR")}`}
        </p>
      </div>

      {/* Bureau */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Bureau exécutif</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topMembers.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Aucun membre du bureau enregistré.
            </p>
          )}
          {topMembers.map((m) => (
            <MemberCard key={m.id} member={m} />
          ))}
        </div>
      </section>

      {/* Ministères */}
      <section className="space-y-6">
        <h2 className="text-2xl font-semibold">Ministères</h2>
        {committee.ministries.map((ministry) => {
          if (ministry.members.length === 0) return null;
          const sorted = [...ministry.members].sort((a, b) => {
            const isMinistre = a.role === "MINISTRE" ? 0 : 1;
            const isMinistreB = b.role === "MINISTRE" ? 0 : 1;
            return isMinistre - isMinistreB || a.fullName.localeCompare(b.fullName);
          });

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
        {committee.ministries.every((m) => m.members.length === 0) && (
          <p className="text-sm text-muted-foreground">
            Aucun membre dans les ministères.
          </p>
        )}
      </section>
    </div>
  );
}

function MemberCard({
  member,
  compact = false,
}: {
  member: {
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
    <div className="rounded-lg border bg-card p-4 flex gap-3 items-start">
      <Avatar
        name={member.fullName}
        src={member.photoUrl}
        size={compact ? 48 : 64}
      />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{member.fullName}</p>
        <Badge variant="secondary" className="mt-1 text-xs">
          {member.roleLabel ?? ROLE_LABEL[member.role]}
        </Badge>
        {member.bio && (
          <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
            {member.bio}
          </p>
        )}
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