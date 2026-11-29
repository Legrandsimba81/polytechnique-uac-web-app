import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Archive, Calendar, Users, FileText, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";
import { YearsSection } from "./years-section";
import { CommitteesSection } from "./committees-section";
import { ArticlesSection } from "./articles-section";
import { ProjectsSection } from "./projects-section";

export const metadata: Metadata = {
  title: "Archives",
  description:
    "Archives du Comité des Étudiants — Polytechnique : années académiques clôturées, anciens comités, articles et projets archivés.",
};

const SECTIONS = ["annees", "comites", "articles", "projets"] as const;
type Section = (typeof SECTIONS)[number];

export default async function ArchivesPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  const { section } = await searchParams;
  const current: Section = SECTIONS.includes(section as Section)
    ? (section as Section)
    : "annees";

  // Compteurs pour les onglets
  const [
    yearsCount,
    committeesCount,
    articlesCount,
    projectsCount,
  ] = await Promise.all([
    prisma.academicYear.count({ where: { status: "CLOSED" } }),
    prisma.committee.count({ where: { status: "ARCHIVED" } }),
    prisma.article.count({ where: { status: "ARCHIVED" } }),
    prisma.project.count({ where: { status: "ARCHIVED" } }),
  ]);

  const tabs = [
    {
      key: "annees" as const,
      label: "Années académiques",
      icon: Calendar,
      count: yearsCount,
    },
    {
      key: "comites" as const,
      label: "Comités",
      icon: Users,
      count: committeesCount,
    },
    {
      key: "articles" as const,
      label: "Articles",
      icon: FileText,
      count: articlesCount,
    },
    {
      key: "projets" as const,
      label: "Projets",
      icon: Lightbulb,
      count: projectsCount,
    },
  ];

  return (
    <div className="container py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Archive className="h-7 w-7 text-primary" />
          Archives
        </h1>
        <p className="text-muted-foreground mt-1">
          Consultez l'historique du Comité des Étudiants — Polytechnique
        </p>
      </div>

      {/* Onglets */}
      <nav className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = current === t.key;
          return (
            <Link
              key={t.key}
              href={`/archives?section=${t.key}`}
              className={cn(
                "inline-flex items-center gap-2 rounded-t-md border-b-2 px-4 py-2 text-sm font-medium transition",
                active
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted"
              )}
            >
              <Icon className="h-4 w-4" />
              {t.label}
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-xs",
                  active
                    ? "bg-primary/15 text-primary"
                    : "bg-muted text-muted-foreground"
                )}
              >
                {t.count}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Contenu de la section */}
      <div>
        {current === "annees" && <YearsSection />}
        {current === "comites" && <CommitteesSection />}
        {current === "articles" && <ArticlesSection />}
        {current === "projets" && <ProjectsSection />}
      </div>
    </div>
  );
}