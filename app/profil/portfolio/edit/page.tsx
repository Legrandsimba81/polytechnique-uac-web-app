import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PORTFOLIO_ROLES } from "@/lib/portfolio";
import { PortfolioForm } from "@/components/portfolio/portfolio-form";
import { Button } from "@/components/ui/button";
import { ExternalLink, FileText } from "lucide-react";

export const metadata = { title: "Mon portfolio" };
export const dynamic = "force-dynamic";

export default async function PortfolioEditPage() {
  const session = await auth();
  const user = session?.user as any;
  if (!user) redirect("/login?callbackUrl=/profil/portfolio/edit");
  if (!PORTFOLIO_ROLES.includes(user.role)) redirect("/profil");

  // ✅ Redirige vers la page de création si le portfolio n'existe pas encore
  const existing = await prisma.portfolio.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (!existing) redirect("/profil/portfolio/new");

  const [portfolio, projects] = await Promise.all([
    prisma.portfolio.findUnique({
      where: { id: existing.id },
      include: { works: { orderBy: { order: "asc" } } },
    }),
    prisma.project.findMany({
      where: { authorId: user.id, status: "PUBLISHED" },
      select: { id: true, title: true, slug: true },
      orderBy: { publishedAt: "desc" },
      take: 30,
    }),
  ]);

  if (!portfolio) redirect("/profil");

  return (
    <div className="container py-12 space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Mon portfolio</h1>
          <p className="text-sm text-muted-foreground">
            Ta page publique personnelle — visible sur{" "}
            <code className="text-xs">/portfolios</code>.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href={`/portfolio/${portfolio.slug}`} target="_blank">
              <ExternalLink className="h-4 w-4 mr-1" /> Voir la version publique
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/profil/portfolio/cv/edit">
              <FileText className="h-4 w-4 mr-1" /> Mon CV
            </Link>
          </Button>
        </div>
      </div>

      <PortfolioForm initial={portfolio} projects={projects} />
    </div>
  );
}