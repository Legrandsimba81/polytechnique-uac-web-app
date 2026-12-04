import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getOrCreateMyPortfolio, PORTFOLIO_ROLES } from "@/lib/portfolio";
import { isAiEnabled } from "@/lib/ai/guard";
import { CvEditorForm } from "@/components/portfolio/cv/cv-editor-form";
import { CvData, emptyCv } from "@/components/portfolio/cv/cv-types";
import { Button } from "@/components/ui/button";
import { ExternalLink, FileText } from "lucide-react";

export const metadata = { title: "Mon CV" };
export const dynamic = "force-dynamic";

export default async function CvEditPage() {
  const session = await auth();
  const user = session?.user as any;
  if (!user) redirect("/login?callbackUrl=/profil/portfolio/cv/edit");
  if (!PORTFOLIO_ROLES.includes(user.role)) redirect("/profil");

  const created = await getOrCreateMyPortfolio();

  const [portfolio, projects] = await Promise.all([
    prisma.portfolio.findUnique({ where: { id: created.id } }),
    prisma.project.findMany({
      where: { authorId: user.id, status: "PUBLISHED" },
      select: { id: true, title: true, slug: true, excerpt: true },
      orderBy: { publishedAt: "desc" },
      take: 30,
    }),
  ]);
  if (!portfolio) redirect("/profil");

  // Charge cvData ou génère un squelette initial
  let initialData: CvData = emptyCv;
  if (portfolio.cvData && typeof portfolio.cvData === "object") {
    initialData = portfolio.cvData as unknown as CvData;
  } else {
    initialData = {
      basics: {
        fullName: user.name ?? "",
        headline: portfolio.headline ?? "",
        email: portfolio.contactEmail ?? user.email ?? "",
        phone: portfolio.phone ?? "",
        location: portfolio.location ?? "",
        photoUrl: portfolio.avatar ?? user.image ?? "",
        summary: portfolio.bio ?? "",
        website: portfolio.website ?? "",
      },
      experiences: [],
      education: [],
      skills: { spoken: [] },
      projects: projects.slice(0, 4).map((p) => ({
        id: Math.random().toString(36).slice(2),
        title: p.title,
        description: p.excerpt ?? "",
        url: `/innovation/${p.slug}`,
        projectId: p.id,
      })),
      certifications: [],
    };
  }

  const aiEnabled = isAiEnabled();
  const template = (portfolio.cvTemplate as "modern" | "minimal") || "modern";
  const visibility = (portfolio.cvVisibility as "public" | "private") || "public";

  return (
    <div className="container py-12 space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Mon CV</h1>
          <p className="text-sm text-muted-foreground">
            Générez un CV professionnel, imprimable en PDF.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href={`/portfolio/${portfolio.slug}/cv`} target="_blank">
              <ExternalLink className="h-4 w-4 mr-1" /> Voir mon CV
            </Link>
          </Button>

          <Button asChild variant="outline">
            <Link href="/profil/portfolio/edit">← Portfolio</Link>
          </Button>
        </div>
      </div>

      <CvEditorForm
        initialData={initialData}
        initialTemplate={template}
        initialVisibility={visibility}
        portfolioId={portfolio.id}
        projects={projects}
        aiEnabled={aiEnabled}
      />
    </div>
  );
}