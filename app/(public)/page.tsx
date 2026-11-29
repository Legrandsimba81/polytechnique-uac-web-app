import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  ArrowRight,
  ArrowUpRight,
  FileText,
  Lightbulb,
  FolderGit2,
  Heart,
  MessageSquare,
  Plus,
  Sparkles,
  Users,
} from "lucide-react";

export const metadata = {
  title: "Bienvenue en Science et Technologies | Polytechnique",
  description:
    "Plateforme du Comité des Étudiants de Polytechnique : articles scientifiques, projets d'innovation et vie académique.",
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [
    publishedArticlesCount,
    publishedProjectsCount,
    membersCount,
    latestArticle,
    latestProject,
  ] = await Promise.all([
    prisma.article.count({ where: { status: "PUBLISHED" } }),
    prisma.project.count({ where: { status: "PUBLISHED" } }),
    prisma.committeeMember.count(),
    prisma.article.findFirst({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      include: {
        category: true,
        author: { select: { name: true } },
        _count: { select: { likes: true, comments: true } },
      },
    }),
    prisma.project.findFirst({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      include: {
        author: { select: { name: true } },
        _count: { select: { likes: true, comments: true } },
      },
    }),
  ]);

  const metrics = [
    {
      label: "Articles publiés",
      value: publishedArticlesCount,
      icon: FileText,
      href: "/articles",
    },
    {
      label: "Projets d'innovation",
      value: publishedProjectsCount,
      icon: FolderGit2,
      href: "/innovation",
    },
    {
      label: "Membres du comité",
      value: membersCount,
      icon: Users,
      href: "/comite",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* HERO */}
      <section className="relative overflow-hidden pt-16 pb-28 md:pt-24 md:pb-36">
        {/* Background effects */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-accent/40 via-background to-background dark:from-accent/20 dark:via-background dark:to-background"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.12),transparent_50%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border)/0.4)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.4)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,#000_60%,transparent_100%)]"
        />

        <div className="container relative">
          <div className="mx-auto max-w-4xl text-center space-y-8">
            {/* Pill badge */}
            <div className="inline-flex items-center gap-2 rounded-full border bg-card/60 backdrop-blur-sm px-4 py-1.5 text-xs font-medium">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span className="text-muted-foreground">
                Comité des Étudiants de Polytechnique
              </span>
            </div>

            {/* Main heading */}
            <div className="space-y-4">
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-7xl">
                Bienvenue en{" "}
                <span className="relative whitespace-nowrap">
                  <span className="relative bg-gradient-to-r from-primary via-lime-600 to-emerald-600 bg-clip-text text-transparent dark:via-lime-400 dark:to-lime-300">
                    Science
                  </span>
                </span>
                <br />
                <span className="bg-gradient-to-r from-primary via-lime-600 to-emerald-600 bg-clip-text text-transparent dark:via-lime-400 dark:to-lime-300">
                  et Technologies
                </span>
              </h1>

              <p className="mx-auto max-w-2xl text-base sm:text-lg text-muted-foreground leading-relaxed">
                Explorez les publications techniques, les prototypes et projets
                d&apos;ingénierie développés par la communauté étudiante, et
                participez à l&apos;innovation de la faculté.
              </p>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button asChild size="lg" className="group">
                <Link href="/innovation">
                  Explorer l&apos;innovation
                  <ArrowRight className="h-4 w-4 ml-1.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="bg-card/80 backdrop-blur-sm"
              >
                <Link href="/articles">Lire les articles</Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                size="lg"
                className="text-muted-foreground hover:text-foreground"
              >
                <Link href="/profil/projets/new">
                  <Plus className="h-4 w-4 mr-1.5" />
                  Publier un projet
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════
          SECTION UNIFIÉE — Métriques + Vitrine projets
          Carte flottante qui chevauche le bas du hero
         ═══════════════════════════════════════════════════════════ */}
      <div className="container relative z-10 -mt-16 md:-mt-20">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-2xl border bg-card shadow-xl shadow-black/5 dark:shadow-black/30 backdrop-blur-md">
          {/* ── Rangée de métriques ── */}
          <div className="grid grid-cols-1 divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {metrics.map((m) => {
              const Icon = m.icon;
              return (
                <Link
                  key={m.label}
                  href={m.href}
                  className="group flex items-center gap-4 px-6 py-5 transition-colors hover:bg-accent/40"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex flex-1 items-baseline justify-between gap-3">
                    <div>
                      <p className="text-2xl font-bold tabular-nums leading-none">
                        {m.value}
                      </p>
                      <p className="mt-1 text-xs font-medium text-muted-foreground">
                        {m.label}
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-muted-foreground/40 transition-all group-hover:text-primary group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </div>
                </Link>
              );
            })}
          </div>

          {/* ── Bannière Vitrine projets ── */}
          <Link
            href="/innovation"
            className="group flex flex-col items-start justify-between gap-4 border-t bg-gradient-to-r from-accent/50 via-accent/20 to-transparent p-5 transition-colors hover:from-accent/70 hover:via-accent/30 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Lightbulb className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-semibold uppercase tracking-widest text-primary">
                    Vitrine Projets
                  </span>
                  <span className="h-1 w-1 rounded-full bg-muted-foreground/40" />
                  <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                    Nouveau
                  </span>
                </div>
                <p className="text-sm font-medium leading-snug sm:text-base">
                  Découvrez des réalisations innovantes et des projets à vendre
                  ou d&apos;inspiration
                </p>
              </div>
            </div>
            <span className="flex shrink-0 items-center gap-2 text-sm font-medium text-primary">
              <span className="hidden sm:inline">Parcourir</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-primary/20 bg-primary/5 transition-all group-hover:bg-primary group-hover:text-primary-foreground">
                <ArrowRight className="h-4 w-4" />
              </span>
            </span>
          </Link>
        </div>
      </div>

      {/* LATEST CONTENT */}
      <section className="container py-16 md:py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-primary">
              <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              À la une
            </div>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Actualités du comité
            </h2>
            <p className="max-w-xl text-sm text-muted-foreground">
              Les dernières publications et innovations de la communauté.
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Latest Article */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  Dernier article
                </span>
              </div>
              <Link
                href="/articles"
                className="group inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Tout voir
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </div>

            {latestArticle ? (
              <Link
                href={`/articles/${latestArticle.slug}`}
                className="group block h-full overflow-hidden rounded-2xl border bg-card transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-xl"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
                  {latestArticle.coverImage ? (
                    <img
                      src={latestArticle.coverImage}
                      alt={latestArticle.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-mono text-muted-foreground">
                      [ ARTICLE · SANS IMAGE ]
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex gap-2">
                    <span className="rounded-md bg-background/90 px-2.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-wider backdrop-blur-sm">
                      Article
                    </span>
                    {latestArticle.category && (
                      <span className="rounded-md bg-primary px-2.5 py-1 text-[10px] font-medium text-primary-foreground">
                        {latestArticle.category.name}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-3 p-6">
                  <h3 className="line-clamp-2 text-xl font-semibold leading-snug transition-colors group-hover:text-primary">
                    {latestArticle.title}
                  </h3>
                  {latestArticle.excerpt && (
                    <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {latestArticle.excerpt}
                    </p>
                  )}

                  <div className="flex items-center justify-between border-t pt-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                        {(latestArticle.author?.name ?? "?")[0]}
                      </div>
                      <span className="text-xs font-medium text-muted-foreground">
                        {latestArticle.author?.name ?? "—"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Heart className="h-3.5 w-3.5" />
                        {latestArticle._count.likes}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="h-3.5 w-3.5" />
                        {latestArticle._count.comments}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ) : (
              <div className="rounded-2xl border border-dashed p-12 text-center">
                <FileText className="mx-auto mb-3 h-8 w-8 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">
                  Aucun article publié pour le moment.
                </p>
              </div>
            )}
          </div>

          {/* Latest Project */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <FolderGit2 className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  Dernier projet
                </span>
              </div>
              <Link
                href="/innovation"
                className="group inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Tout voir
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </div>

            {latestProject ? (
              <Link
                href={`/innovation/${latestProject.slug}`}
                className="group block h-full overflow-hidden rounded-2xl border bg-card transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-xl"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
                  {latestProject.coverImage ? (
                    <img
                      src={latestProject.coverImage}
                      alt={latestProject.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-mono text-muted-foreground">
                      [ PROJET · SANS IMAGE ]
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                    <span className="rounded-md bg-background/90 px-2.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-wider backdrop-blur-sm">
                      Projet
                    </span>
                    {latestProject.department && (
                      <span className="rounded-md bg-primary px-2.5 py-1 text-[10px] font-medium text-primary-foreground">
                        {latestProject.department}
                      </span>
                    )}
                    {latestProject.projectType && (
                      <span className="rounded-md bg-secondary px-2.5 py-1 text-[10px] font-medium text-secondary-foreground">
                        {latestProject.projectType}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-3 p-6">
                  <h3 className="line-clamp-2 text-xl font-semibold leading-snug transition-colors group-hover:text-primary">
                    {latestProject.title}
                  </h3>
                  {latestProject.excerpt && (
                    <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {latestProject.excerpt}
                    </p>
                  )}

                  <div className="flex items-center justify-between border-t pt-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                        {(latestProject.author?.name ?? "É")[0]}
                      </div>
                      <span className="text-xs font-medium text-muted-foreground">
                        {latestProject.author?.name ?? "Étudiant"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Heart className="h-3.5 w-3.5" />
                        {latestProject._count.likes}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="h-3.5 w-3.5" />
                        {latestProject._count.comments}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ) : (
              <div className="rounded-2xl border border-dashed p-12 text-center">
                <FolderGit2 className="mx-auto mb-3 h-8 w-8 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">
                  Aucun projet publié pour le moment.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="border-t bg-gradient-to-b from-background to-accent/20 dark:to-accent/10">
        <div className="container space-y-5 py-16 text-center md:py-20">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Vous avez un projet à partager ?
          </h2>
          <p className="mx-auto max-w-lg text-sm text-muted-foreground sm:text-base">
            Rejoignez la communauté et présentez vos innovations à vos pairs.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button asChild size="lg">
              <Link href="/profil/projets/new">
                <Plus className="mr-1.5 h-4 w-4" />
                Publier un projet
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/articles">Lire les articles</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}