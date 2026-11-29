import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { MetadataDisplay } from "@/components/project/metadata-display";
import { SitePreview } from "@/components/project/site-preview";
import {
  DEPARTMENT_LABEL,
  DEPARTMENT_COLOR,
  PROJECT_TYPE_LABEL,
} from "@/lib/innovations";
import { ArrowLeft, Archive, Github, ExternalLink, Play } from "lucide-react";
import { cn } from "@/lib/utils";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = await prisma.project.findUnique({ where: { slug } });
  if (!p || p.status !== "ARCHIVED") {
    return { title: "Projet introuvable", robots: { index: false } };
  }
  const url = `${BASE_URL}/archives/projets/${p.slug}`;
  return {
    title: `${p.title} — Archives`,
    description: p.excerpt ?? undefined,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: p.title,
      description: p.excerpt ?? undefined,
      url,
      images: p.coverImage
        ? [
            {
              url: p.coverImage.startsWith("http")
                ? p.coverImage
                : `${BASE_URL}${p.coverImage}`,
              width: 1200,
              height: 630,
              alt: p.title,
            },
          ]
        : undefined,
    },
  };
}

export default async function ArchiveProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const project = await prisma.project.findUnique({
    where: { slug },
    include: {
      author: { select: { name: true, email: true, image: true } },
      images: { orderBy: { order: "asc" } },
    },
  });

  if (!project) notFound();
  if (project.status !== "ARCHIVED") notFound();

  // Projets archivés du même département
  const related = await prisma.project.findMany({
    where: {
      status: "ARCHIVED",
      department: project.department,
      id: { not: project.id },
    },
    orderBy: { publishedAt: "desc" },
    take: 5,
    include: { author: { select: { name: true } } },
  });

  const authorName = project.author.name ?? project.author.email ?? "Étudiant";
  const links = (project.links as any) ?? {};
  const metadata = (project.metadata as any) ?? null;

  return (
    <div className="container py-12">
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <article className="space-y-6 min-w-0">
          {/* Bouton retour */}
          <Button asChild variant="ghost" size="sm" className="w-fit">
            <Link href="/archives?section=projets">
              <ArrowLeft className="h-3.5 w-3.5 mr-1" />
              Retour aux archives
            </Link>
          </Button>

          {/* Bandeau archive */}
          <div className="rounded-lg border bg-muted/50 p-3 flex items-center gap-2 text-sm">
            <Archive className="h-4 w-4 text-primary shrink-0" />
            <span>
              📦 <strong>Projet archivé</strong> — conservé à titre historique,
              non modifiable.
            </span>
          </div>

          {project.coverImage && (
            <img
              src={project.coverImage}
              alt={project.title}
              className="w-full rounded-xl max-h-[500px] object-cover"
            />
          )}

          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium",
                  DEPARTMENT_COLOR[project.department]
                )}
              >
                {DEPARTMENT_LABEL[project.department]}
              </span>
              <Badge variant="secondary">
                {PROJECT_TYPE_LABEL[project.department]?.[project.projectType] ??
                  project.projectType}
              </Badge>
              <Badge variant="outline" className="text-xs">
                Archivé
              </Badge>
              <span className="text-sm text-muted-foreground">
                {project.publishedAt.toLocaleDateString("fr-FR", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              {project.title}
            </h1>

            {project.excerpt && (
              <p className="text-lg text-muted-foreground">{project.excerpt}</p>
            )}

            <div className="flex items-center gap-3 pt-2 border-t">
              <Avatar name={authorName} src={project.author.image} size={40} />
              <div>
                <p className="text-sm font-medium">{authorName}</p>
                <p className="text-xs text-muted-foreground">
                  Publié le {project.publishedAt.toLocaleDateString("fr-FR")}
                </p>
              </div>
            </div>

            {project.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {project.tags.map((t) => (
                  <Badge key={t} variant="outline" className="text-xs">
                    {t}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div
            className="prose prose-neutral dark:prose-invert max-w-none"
            dangerouslySetInnerHTML={{ __html: project.content }}
          />

          <MetadataDisplay
            department={project.department}
            metadata={metadata}
          />

          {/* Liens */}
          {(links.github || links.website || links.demo || links.video) && (
            <div className="flex flex-wrap gap-2">
              {links.github && (
                <Button asChild variant="outline" size="sm">
                  <a
                    href={links.github}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Github className="h-4 w-4 mr-1" /> Code source
                  </a>
                </Button>
              )}
              {links.website && (
                <Button asChild variant="outline" size="sm">
                  <a
                    href={links.website}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="h-4 w-4 mr-1" /> Site web
                  </a>
                </Button>
              )}
              {links.demo && (
                <Button asChild variant="outline" size="sm">
                  <a
                    href={links.demo}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Play className="h-4 w-4 mr-1" /> Démo live
                  </a>
                </Button>
              )}
              {links.video && (
                <Button asChild variant="outline" size="sm">
                  <a
                    href={links.video}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Play className="h-4 w-4 mr-1" /> Vidéo
                  </a>
                </Button>
              )}
            </div>
          )}

          {(links.website || links.demo) && (
            <div className="pt-4 border-t">
              <SitePreview url={links.website ?? links.demo} />
            </div>
          )}

          {project.images.length > 0 && (
            <section className="space-y-3 pt-6 border-t">
              <h2 className="text-lg font-semibold">Galerie</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {project.images.map((img) => (
                  <figure key={img.id} className="space-y-1">
                    <img
                      src={img.url}
                      alt={img.caption ?? ""}
                      className="rounded-lg w-full h-48 object-cover"
                    />
                    {img.caption && (
                      <figcaption className="text-xs text-muted-foreground">
                        {img.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </section>
          )}

          <div className="pt-4 border-t text-xs text-muted-foreground text-center">
            Ce projet fait partie des archives historiques du comité. Les
            interactions (likes, commentaires) sont désactivées.
          </div>
        </article>

        {/* Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-24 self-start">
          <h2 className="font-semibold text-lg flex items-center gap-2">
            <Archive className="h-4 w-4 text-primary" />
            Autres projets {DEPARTMENT_LABEL[project.department]}
          </h2>
          <div className="space-y-3">
            {related.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Aucun autre projet archivé dans ce département.
              </p>
            )}
            {related.map((r) => (
              <Link
                key={r.id}
                href={`/archives/projets/${r.slug}`}
                className="block rounded-lg border bg-card p-3 hover:bg-accent transition"
              >
                <p className="text-sm font-medium line-clamp-2">{r.title}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {r.author.name ?? "Étudiant"}
                </p>
              </Link>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}