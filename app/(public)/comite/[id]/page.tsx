import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ROLE_LABEL } from "@/lib/committee";
import {
  ArrowLeft,
  Mail,
  Phone,
  MessageCircle,
  Building2,
  Calendar,
} from "lucide-react";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const member = await prisma.committeeMember.findUnique({
    where: { id },
    select: {
      fullName: true,
      role: true,
      roleLabel: true,
      bio: true,
      committee: { select: { name: true, year: true } },
    },
  });

  if (!member) {
    return { title: "Membre introuvable — Comité" };
  }

  const roleText = member.roleLabel ?? ROLE_LABEL[member.role] ?? member.role;
  return {
    title: `${member.fullName} — ${roleText}`,
    description:
      member.bio?.slice(0, 155) ??
      `${member.fullName}, ${roleText} (${member.committee.name} · ${member.committee.year}).`,
  };
}

export default async function CommitteeMemberDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const member = await prisma.committeeMember.findUnique({
    where: { id },
    include: {
      committee: {
        select: {
          id: true,
          name: true,
          year: true,
          status: true,
        },
      },
      ministry: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  if (!member) {
    notFound();
  }

  const roleText = member.roleLabel ?? ROLE_LABEL[member.role] ?? member.role;
  const whatsappClean = member.whatsapp ? member.whatsapp.replace(/\D/g, "") : "";
  const backHref =
    member.committee.status === "ARCHIVED"
      ? `/archives/comites/${member.committee.id}`
      : "/comite";

  return (
    <div className="container max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href={backHref}>
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Retour au comité
          </Link>
        </Button>
      </div>

      {/* Carte principale du profil */}
      <div className="rounded-xl border bg-card p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="shrink-0">
            <Avatar name={member.fullName} src={member.photoUrl} size={112} />
          </div>

          <div className="flex-1 text-center sm:text-left space-y-3 min-w-0">
            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                {member.fullName}
              </h1>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <Badge variant="secondary" className="text-xs sm:text-sm">
                  {roleText}
                </Badge>
                {member.ministry && (
                  <Badge variant="outline" className="text-xs sm:text-sm">
                    <Building2 className="h-3.5 w-3.5 mr-1" />
                    {member.ministry.name}
                  </Badge>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-sm text-muted-foreground pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-primary" />
                {member.committee.name} · Mandat {member.committee.year}
              </span>
            </div>

            {/* Boutons de contact */}
            <div className="pt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
              {member.email && (
                <Button asChild variant="outline" size="sm">
                  <a href={`mailto:${member.email}`}>
                    <Mail className="h-4 w-4 mr-1.5" />
                    {member.email}
                  </a>
                </Button>
              )}

              {member.phone && (
                <Button asChild variant="outline" size="sm">
                  <a href={`tel:${member.phone}`}>
                    <Phone className="h-4 w-4 mr-1.5" />
                    {member.phone}
                  </a>
                </Button>
              )}

              {whatsappClean && (
                <Button asChild variant="outline" size="sm">
                  <a
                    href={`https://wa.me/${whatsappClean}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="h-4 w-4 mr-1.5 text-emerald-600" />
                    WhatsApp
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Biographie / Attributions */}
      {member.bio && (
        <section className="rounded-xl border bg-card p-6 shadow-sm space-y-3">
          <h2 className="text-lg font-semibold">Biographie & Attributions</h2>
          <p className="whitespace-pre-wrap text-sm sm:text-base leading-relaxed text-muted-foreground">
            {member.bio}
          </p>
        </section>
      )}
    </div>
  );
}