import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { ArrowLeft, Archive } from "lucide-react";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await prisma.article.findUnique({ where: { slug } });
  if (!article || article.status !== "ARCHIVED") {
    return { title: "Article introuvable", robots: { index: false } };
  }
  const url = `${BASE_URL}/archives/articles/${article.slug}`;
  return {
    title: `${article.title} — Archives`,
    description: article.excerpt ?? undefined,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: article.title,
      description: article.excerpt ?? undefined,
      url,
      publishedTime: article.publishedAt?.toISOString(),
      modifiedTime: article.updatedAt.toISOString(),
      images: article.coverImage
        ? [
            {
              url: article.coverImage.startsWith("http")
                ? article.coverImage
                : `${BASE_URL}${article.coverImage}`,
              width: 1200,
              height: 630,
              alt: article.title,
            },
          ]
        : undefined,
    },
  };
}

export default async function ArchiveArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const article = await prisma.article.findUnique({
    where: { slug },
    include: {
      category: true,
      author: { select: { name: true, email: true, image: true } },
      secondaryImages: { orderBy: { order: "asc" } },
    },
  });

  if (!article) notFound();
  // Page dédiée aux archives : seule une version ARCHIVED est accessible ici
  if (article.status !== "ARCHIVED") notFound();

  // Articles archivés récents (hors article courant)
  const recent = await prisma.article.findMany({
    where: { status: "ARCHIVED", id: { not: article.id } },
    orderBy: { publishedAt: "desc" },
    take: 5,
    include: { category: true },
  });

  const authorName = article.author.name ?? article.author.email ?? "Auteur";

  return (
    <div className="container py-12">
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <article className="space-y-6 min-w-0">
          {/* Bouton retour */}
          <Button asChild variant="ghost" size="sm" className="w-fit">
            <Link href="/archives?section=articles">
              <ArrowLeft className="h-3.5 w-3.5 mr-1" />
              Retour aux archives
            </Link>
          </Button>

          {/* Bandeau archive */}
          <div className="rounded-lg border bg-muted/50 p-3 flex items-center gap-2 text-sm">
            <Archive className="h-4 w-4 text-primary shrink-0" />
            <span>
              📦 <strong>Article archivé</strong> — conservé à titre
              historique, non modifiable.
            </span>
          </div>

          {article.coverImage && (
            <img
              src={article.coverImage}
              alt={article.title}
              className="w-full rounded-xl object-cover max-h-[500px]"
            />
          )}

          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              {article.category && (
                <Badge variant="secondary">{article.category.name}</Badge>
              )}
              <Badge variant="outline" className="text-xs">
                Archivé
              </Badge>
              <span className="text-sm text-muted-foreground">
                {article.publishedAt?.toLocaleDateString("fr-FR", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
              {article.title}
            </h1>

            {article.excerpt && (
              <p className="text-lg text-muted-foreground">{article.excerpt}</p>
            )}

            <div className="flex items-center gap-3 pt-2 border-t">
              <Avatar name={authorName} src={article.author.image} size={40} />
              <div>
                <p className="text-sm font-medium">{authorName}</p>
                <p className="text-xs text-muted-foreground">
                  {article.publishedAt
                    ? `Publié le ${article.publishedAt.toLocaleDateString("fr-FR")}`
                    : ""}
                </p>
              </div>
            </div>
          </div>

          <div
            className="prose prose-neutral dark:prose-invert max-w-none"
            dangerouslySetInnerHTML={{ __html: article.content }}
          />

          {article.secondaryImages.length > 0 && (
            <section className="space-y-3 pt-6 border-t">
              <h2 className="text-lg font-semibold">Galerie</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {article.secondaryImages.map((img) => (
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

          {/* Note bas de page — pas de likes/commentaires en mode archive */}
          <div className="pt-4 border-t text-xs text-muted-foreground text-center">
            Cet article fait partie des archives historiques du comité. Les
            interactions (likes, commentaires) sont désactivées.
          </div>
        </article>

        {/* Sidebar */}
        <aside className="space-y-4 lg:sticky lg:top-24 self-start">
          <h2 className="font-semibold text-lg flex items-center gap-2">
            <Archive className="h-4 w-4 text-primary" />
            Autres articles archivés
          </h2>
          <div className="space-y-3">
            {recent.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Aucun autre article archivé.
              </p>
            )}
            {recent.map((r) => (
              <Link
                key={r.id}
                href={`/archives/articles/${r.slug}`}
                className="block rounded-lg border bg-card p-3 hover:bg-accent transition"
              >
                <p className="text-sm font-medium line-clamp-2">{r.title}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {r.category?.name ??
                    r.publishedAt?.toLocaleDateString("fr-FR") ??
                    ""}
                </p>
              </Link>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}