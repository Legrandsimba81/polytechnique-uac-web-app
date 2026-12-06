import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { ProjectCard } from "@/components/project/project-card";
import { InnovationFilters } from "./filters";
import type { ProjectDepartment } from "@/lib/innovations";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Plus, Archive } from "lucide-react";

export const metadata = { title: "Innovation" };
export const dynamic = "force-dynamic";

export default async function InnovationPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    dept?: string;
    type?: string;
    sort?: string;
  }>;
}) {
  const session = await auth();
  const role = (session?.user as { role?: string } | undefined)?.role;
  const canPublishProject = role !== "USER" && Boolean(session?.user);

  const { q, dept, type, sort } = await searchParams;

  const where: any = { status: "PUBLISHED" };

  if (dept && dept !== "ALL") where.department = dept as ProjectDepartment;
  if (type && type !== "ALL") where.projectType = type;
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { excerpt: { contains: q, mode: "insensitive" } },
      { tags: { has: q } },
    ];
  }

  // ─── Tri multi-niveaux ─────────────────────────────
  const orderBy: Prisma.ProjectOrderByWithRelationInput[] =
    sort === "recent"
      ? [
          { publishedAt: "desc" },
          { likes: { _count: "desc" } },
        ]
      : [
          { likes: { _count: "desc" } },
          { comments: { _count: "desc" } },
          { viewCount: "desc" },
          { publishedAt: "desc" },
        ];

  const projects = await prisma.project.findMany({
    where,
    orderBy,
    include: {
      author: { select: { name: true } },
      _count: { select: { likes: true, comments: true } },
    },
  });

  return (
    <div className="container max-w-6xl mx-auto px-3 sm:px-6 py-8 sm:py-12 space-y-6 sm:space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Innovation</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Découvrez les projets des étudiants de la Faculté de Polytechnique
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/archives?section=projets">
              <Archive className="h-4 w-4 mr-1" />
              Archives
            </Link>
          </Button>
          {canPublishProject && (
            <Button asChild size="sm">
              <Link href="/profil/projets/new">
                <Plus className="h-4 w-4 mr-1" />
                Publier un projet
              </Link>
            </Button>
          )}
        </div>
      </div>

      <InnovationFilters
        initialQ={q ?? ""}
        initialDept={dept ?? "ALL"}
        initialType={type ?? "ALL"}
        initialSort={sort ?? "popular"}
      />

      {projects.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card/50 p-10 sm:p-12 text-center space-y-2">
          <p className="text-base sm:text-lg font-medium">Aucun projet trouvé</p>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Essayez un autre département ou modifiez votre recherche.
          </p>
        </div>
      ) : (
        /* 2 colonnes sur mobile (grid-cols-2), 3 colonnes sur grand écran (lg:grid-cols-3) */
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
          {projects.map((p) => (
            <ProjectCard
              key={p.id}
              project={{
                slug: p.slug,
                title: p.title,
                excerpt: p.excerpt,
                coverImage: p.coverImage,
                department: p.department,
                projectType: p.projectType,
                authorName: p.author.name ?? "Étudiant",
                _count: p._count,
                viewCount: p.viewCount,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}