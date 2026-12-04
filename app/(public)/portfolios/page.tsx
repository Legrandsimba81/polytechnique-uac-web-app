import Link from "next/link";
import { Search, UserPlus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { PORTFOLIO_ROLES } from "@/lib/portfolio";
import { PortfolioCard } from "@/components/portfolio/portfolio-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Portfolios des étudiants",
  description:
    "Découvrez les portfolios publics des étudiants de la Faculté Polytechnique — classés par note de la communauté.",
};
export const dynamic = "force-dynamic";

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default async function PortfoliosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const session = await auth();
  const user = session?.user as any;
  const canCreate = user && PORTFOLIO_ROLES.includes(user.role);

  const where: any = { isPublic: true };
  if (q && q.trim()) {
    const query = q.trim();
    where.OR = [
      { headline: { contains: query, mode: "insensitive" } },
      { bio: { contains: query, mode: "insensitive" } },
      { skills: { has: query } },
      { user: { name: { contains: query, mode: "insensitive" } } },
    ];
  }

  const portfolios = await prisma.portfolio.findMany({
    where,
    orderBy: [
      { averageRating: "desc" },
      { ratingCount: "desc" },
      { viewCount: "desc" },
      { createdAt: "desc" },
    ],
    take: 60,
    include: {
      user: { select: { name: true, image: true } },
      _count: { select: { works: true, ratings: true } },
    },
  });

  return (
    <div className="container py-12 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Portfolios</h1>
          <p className="text-muted-foreground mt-1">
            Découvrez les étudiants de la faculté, classés par note de la
            communauté.
          </p>
        </div>
        {canCreate && (
          <Button asChild>
            <Link href="/profil/portfolio/edit">
              <UserPlus className="h-4 w-4 mr-1" /> Mon portfolio
            </Link>
          </Button>
        )}
      </div>

      <form method="GET" className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={q ?? ""}
            placeholder="Rechercher par nom, skill..."
            className="pl-9"
          />
        </div>
        <Button type="submit">Rechercher</Button>
      </form>

      {portfolios.length === 0 && (
        <div className="rounded-xl border p-12 text-center space-y-2">
          <p className="text-lg font-medium">Aucun portfolio trouvé</p>
          <p className="text-sm text-muted-foreground">
            Essayez une autre recherche ou soyez le premier à créer le vôtre.
          </p>
          {canCreate && (
            <Button asChild>
              <Link href="/profil/portfolio/edit">Créer mon portfolio</Link>
            </Button>
          )}
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {portfolios.map((p) => (
          <PortfolioCard
            key={p.id}
            portfolio={{
              slug: p.slug,
              headline: p.headline,
              avatar: p.avatar,
              coverImage: p.coverImage,
              averageRating: p.averageRating,
              ratingCount: p.ratingCount,
              viewCount: p.viewCount,
              skills: p.skills,
              userName: p.user.name,
              userImage: p.user.image,
              _count: p._count,
            }}
          />
        ))}
      </div>
    </div>
  );
}