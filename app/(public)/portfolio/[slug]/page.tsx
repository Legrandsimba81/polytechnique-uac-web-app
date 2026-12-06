import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ShareMenu } from "@/components/shared/share-menu";
import { RatingStars } from "@/components/portfolio/rating-stars";
import {
  ExternalLink,
  MapPin,
  Mail,
  Phone,
  Globe,
  Github,
  Linkedin,
  Twitter,
  Pencil,
  FileText,
  BadgeCheck,
} from "lucide-react";

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = await prisma.portfolio.findUnique({
    where: { slug },
    include: { user: { select: { name: true } } },
  });
  if (!p || !p.isPublic) return { title: "Portfolio introuvable" };

  const url = `${BASE_URL}/portfolio/${p.slug}`;
  const name = p.user.name ?? "Étudiant";
  const description =
    p.headline ?? p.bio?.slice(0, 155) ?? `Portfolio de ${name}`;

  return {
    title: `${name} — Portfolio`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "profile",
      title: `${name} — Portfolio`,
      description,
      url,
      images: p.coverImage
        ? [{ url: p.coverImage, width: 1600, height: 500, alt: name }]
        : p.avatar
          ? [{ url: p.avatar, width: 400, height: 400, alt: name }]
          : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${name} — Portfolio`,
      description,
    },
  };
}

export default async function PortfolioPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await auth();
  const userId = (session?.user as any)?.id;
  const role = (session?.user as any)?.role;
  const isAdmin = role === "ADMIN" || role === "SUPER_ADMIN";

  const portfolio = await prisma.portfolio.findUnique({
    where: { slug },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          projects: {
            where: { status: "PUBLISHED" },
            select: {
              id: true,
              slug: true,
              title: true,
              excerpt: true,
              coverImage: true,
            },
            orderBy: { publishedAt: "desc" },
            take: 12,
          },
        },
      },
      works: { orderBy: { order: "asc" } },
      ratings: userId ? { where: { userId }, select: { value: true } } : false,
    },
  });

  if (!portfolio) notFound();

  const isOwner = userId === portfolio.userId;
  if (!portfolio.isPublic && !isOwner && !isAdmin) notFound();

  prisma.portfolio
    .update({
      where: { id: portfolio.id },
      data: { viewCount: { increment: 1 } },
    })
    .catch(() => {});

  const myRating =
    userId && (portfolio as any).ratings?.length > 0
      ? (portfolio as any).ratings[0].value
      : null;

  const name = portfolio.user.name ?? "Étudiant";
  const url = `${BASE_URL}/portfolio/${portfolio.slug}`;

  const collabProjects = await prisma.project.findMany({
    where: {
      status: "PUBLISHED",
      authorId: { not: portfolio.userId },
      collaborators: { some: { userId: portfolio.userId } },
    },
    select: {
      id: true,
      slug: true,
      title: true,
      coverImage: true,
    },
    orderBy: { publishedAt: "desc" },
    take: 6,
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: {
      "@type": "Person",
      name,
      url,
      image: portfolio.avatar ?? portfolio.user.image ?? undefined,
      jobTitle: portfolio.headline ?? undefined,
      email: portfolio.contactEmail ?? undefined,
      address: portfolio.location ?? undefined,
      sameAs: [
        portfolio.website,
        portfolio.github,
        portfolio.linkedin,
        portfolio.twitter,
      ].filter(Boolean),
      knowsAbout: portfolio.skills,
    },
  };

  return (
    <div className="container py-8 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {!portfolio.isPublic && (
        <div className="rounded-lg border border-orange-500/30 bg-orange-500/10 p-3 text-sm">
          ⚠️ Ce portfolio est privé — visible uniquement par vous et les
          admins.
        </div>
      )}

      {/* 1. Image de couverture dans un conteneur */}
      <div className="overflow-hidden rounded-xl border bg-muted h-44 sm:h-60 w-full">
        {portfolio.coverImage ? (
          <img
            src={portfolio.coverImage}
            alt={`Couverture de ${name}`}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary/20 to-primary/5" />
        )}
      </div>

      {/* 2. En-tête sous la couverture : photo à gauche, nom + badge bleu + accroche + étoiles à droite */}
      <div className="rounded-xl border bg-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <div className="shrink-0">
              <Avatar
                name={name}
                src={portfolio.avatar ?? portfolio.user.image}
                size={96}
              />
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <h1 className="text-2xl font-bold truncate">{name}</h1>
                <BadgeCheck className="h-5 w-5 shrink-0 text-blue-500 fill-blue-500 [&>path:last-child]:stroke-white" />
              </div>

              {portfolio.headline && (
                <p className="text-muted-foreground">{portfolio.headline}</p>
              )}

              <div className="pt-1">
                <RatingStars
                  portfolioId={portfolio.id}
                  average={portfolio.averageRating}
                  count={portfolio.ratingCount}
                  myRating={myRating}
                  canRate={!!userId && !isOwner}
                  isAuthenticated={!!userId}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <ShareMenu url={url} title={`${name} — Portfolio`} />
            <div className="flex flex-wrap gap-2">
              {isOwner && (
                <Button asChild size="sm" variant="outline">
                  <Link href="/profil/portfolio/edit">
                    <Pencil className="h-3.5 w-3.5 mr-1" /> Modifier
                  </Link>
                </Button>
              )}
              {(portfolio.cvData || portfolio.cvUrl) && (
                <Button asChild size="sm" variant="outline">
                  <Link href={`/portfolio/${portfolio.slug}/cv`}>
                    <FileText className="h-3.5 w-3.5 mr-1" /> CV
                  </Link>
                </Button>
              )}
              {isOwner && !portfolio.cvData && !portfolio.cvUrl && (
                <Button asChild size="sm" variant="outline">
                  <Link href="/profil/portfolio/cv/edit">
                    <FileText className="h-3.5 w-3.5 mr-1" /> Créer CV
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Contact row */}
        <div className="mt-5 pt-4 border-t flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          {portfolio.location && (
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> {portfolio.location}
            </span>
          )}
          {portfolio.contactEmail && (
            <a
              href={`mailto:${portfolio.contactEmail}`}
              className="flex items-center gap-1 hover:text-primary"
            >
              <Mail className="h-3.5 w-3.5" /> Email
            </a>
          )}
          {portfolio.phone && (
            <a
              href={`tel:${portfolio.phone}`}
              className="flex items-center gap-1 hover:text-primary"
            >
              <Phone className="h-3.5 w-3.5" /> {portfolio.phone}
            </a>
          )}
          {portfolio.website && (
            <a
              href={portfolio.website}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 hover:text-primary"
            >
              <Globe className="h-3.5 w-3.5" /> Site
            </a>
          )}
          {portfolio.github && (
            <a
              href={portfolio.github}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 hover:text-primary"
            >
              <Github className="h-3.5 w-3.5" /> GitHub
            </a>
          )}
          {portfolio.linkedin && (
            <a
              href={portfolio.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 hover:text-primary"
            >
              <Linkedin className="h-3.5 w-3.5" /> LinkedIn
            </a>
          )}
          {portfolio.twitter && (
            <a
              href={portfolio.twitter}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 hover:text-primary"
            >
              <Twitter className="h-3.5 w-3.5" /> Twitter
            </a>
          )}
        </div>
      </div>

      {/* 3. À propos dans un conteneur */}
      {portfolio.bio && (
        <section className="rounded-xl border bg-card p-6 space-y-2">
          <h2 className="text-xl font-semibold">À propos</h2>
          <p className="whitespace-pre-wrap text-sm leading-relaxed">
            {portfolio.bio}
          </p>
        </section>
      )}

      {/* Compétences */}
      {portfolio.skills.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Compétences</h2>
          <div className="flex flex-wrap gap-1.5">
            {portfolio.skills.map((s) => (
              <Badge key={s} variant="outline">
                {s}
              </Badge>
            ))}
          </div>
        </section>
      )}

      {/* Oeuvres / Réalisations */}
      {portfolio.works.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Réalisations</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {portfolio.works.map((w) => {
              const content = (
                <>
                  {w.imageUrl && (
                    <img
                      src={w.imageUrl}
                      alt={w.title}
                      className="h-40 w-full object-cover"
                    />
                  )}
                  <div className="p-3 space-y-1 flex-1 flex flex-col">
                    <h3 className="font-medium group-hover:text-primary transition line-clamp-2">
                      {w.title}
                    </h3>
                    {w.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {w.description}
                      </p>
                    )}
                    {w.externalUrl && (
                      <span className="mt-auto pt-2 text-xs text-muted-foreground flex items-center gap-1">
                        <ExternalLink className="h-3 w-3" /> Voir
                      </span>
                    )}
                  </div>
                </>
              );

              return w.externalUrl ? (
                <a
                  key={w.id}
                  href={w.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group rounded-xl border bg-card overflow-hidden hover:shadow-md transition flex flex-col"
                >
                  {content}
                </a>
              ) : (
                <div
                  key={w.id}
                  className="rounded-xl border bg-card overflow-hidden flex flex-col"
                >
                  {content}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Projets publiés */}
      {portfolio.user.projects.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Projets publiés</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {portfolio.user.projects.map((p) => (
              <Link
                key={p.id}
                href={`/innovation/${p.slug}`}
                className="group rounded-xl border bg-card overflow-hidden hover:shadow-md transition flex flex-col"
              >
                {p.coverImage && (
                  <img
                    src={p.coverImage}
                    alt={p.title}
                    className="h-40 w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                )}
                <div className="p-3">
                  <h3 className="font-medium group-hover:text-primary transition line-clamp-2">
                    {p.title}
                  </h3>
                  {p.excerpt && (
                    <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                      {p.excerpt}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Collaborations */}
      {collabProjects.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">En collaboration sur</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {collabProjects.map((p) => (
              <Link
                key={p.id}
                href={`/innovation/${p.slug}`}
                className="group rounded-xl border bg-card overflow-hidden hover:shadow-md transition"
              >
                {p.coverImage && (
                  <img
                    src={p.coverImage}
                    alt={p.title}
                    className="h-40 w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                )}
                <div className="p-3">
                  <h3 className="font-medium group-hover:text-primary transition line-clamp-2">
                    {p.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {portfolio.works.length === 0 &&
        portfolio.user.projects.length === 0 &&
        collabProjects.length === 0 && (
          <div className="rounded-xl border p-12 text-center space-y-2">
            <p className="text-lg font-medium">Portfolio vide pour le moment</p>
            <p className="text-sm text-muted-foreground">
              {isOwner
                ? "Ajoutez des oeuvres ou publiez un projet pour enrichir votre portfolio."
                : "Aucun projet publié pour cet étudiant."}
            </p>
            {isOwner && (
              <Button asChild>
                <Link href="/profil/portfolio/edit">Modifier mon portfolio</Link>
              </Button>
            )}
          </div>
        )}
    </div>
  );
}