// app/portfolio/page.tsx (ou le chemin de ta page portfolios)
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { PORTFOLIO_ROLES } from "@/lib/portfolio";
import { PortfolioCard } from "@/components/portfolio/portfolio-card";
import { PortfoliosSearchSection } from "@/components/portfolio/portfolios-search-section";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Portfolios des étudiants",
  description:
    "Découvrez les portfolios publics des étudiants de la Faculté Polytechnique — classés par note de la communauté.",
};
export const dynamic = "force-dynamic";

export default async function PortfoliosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const session = await auth();
  const user = session?.user as any;
  const canCreate = Boolean(user && PORTFOLIO_ROLES.includes(user.role));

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
    <div className="container max-w-6xl mx-auto px-3 sm:px-6 py-8 sm:py-10 space-y-6 sm:space-y-8">
      <PortfoliosSearchSection q={q} canCreate={canCreate} />

      {portfolios.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card/50 p-10 sm:p-12 text-center space-y-3">
          <p className="text-base sm:text-lg font-semibold">
            Aucun portfolio trouvé
          </p>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
            Essayez une autre recherche ou soyez le premier à créer le vôtre.
          </p>
          {canCreate && (
            <div className="pt-2">
              <Button asChild size="sm">
                <Link href="/profil/portfolio/edit">Créer mon portfolio</Link>
              </Button>
            </div>
          )}
        </div>
      ) : (
        /* Grille : 2 colonnes sur mobile (grid-cols-2), 3 colonnes sur grand écran (lg:grid-cols-3) */
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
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
      )}
    </div>
  );
}