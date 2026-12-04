import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { CvPreview } from "@/components/portfolio/cv/cv-preview";
import { CvData } from "@/components/portfolio/cv/cv-types";
import { Button } from "@/components/ui/button";
import { PrintButton } from "./print-button";
import { Pencil, Download } from "lucide-react";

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
  if (!p || p.cvVisibility !== "public") return { title: "CV introuvable" };
  const name = p.user.name ?? "Étudiant";
  return {
    title: `CV — ${name}`,
    description: `CV de ${name} — ${p.headline ?? "Portfolio étudiant"}`,
    alternates: { canonical: `${BASE_URL}/portfolio/${slug}/cv` },
    robots: { index: false }, // pas d'indexation de la page CV directement
  };
}

export default async function CvPage({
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
    include: { user: { select: { id: true, name: true } } },
  });
  if (!portfolio) notFound();

  const isOwner = userId === portfolio.userId;
  const canView =
    portfolio.cvVisibility === "public" || isOwner || isAdmin;
  if (!canView) notFound();

  const cvData = portfolio.cvData as unknown as CvData | null;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 py-8 print:bg-white print:py-0">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @media print {
              @page { size: A4; margin: 12mm; }
              html, body { background: white !important; }
              .no-print { display: none !important; }
              .cv-print-wrapper { padding: 0 !important; margin: 0 !important; box-shadow: none !important; max-width: none !important; }
              .cv-template { box-shadow: none !important; border-radius: 0 !important; }
            }
            @media screen {
              .cv-template {
                box-shadow: 0 4px 20px rgba(0,0,0,0.08);
                border-radius: 8px;
              }
            }
          `,
        }}
      />

      <div className="max-w-4xl mx-auto px-4">
        {/* Barre d'actions (masquée en impression) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 mb-6">
          <Link
            href={`/portfolio/${slug}`}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← Retour au portfolio
          </Link>
          <div className="flex gap-2">
            {isOwner && (
              <Button asChild variant="outline" size="sm">
                <Link href="/profil/portfolio/cv/edit">
                  <Pencil className="h-3.5 w-3.5 mr-1" /> Modifier
                </Link>
              </Button>
            )}
            {portfolio.cvUrl && (
              <Button asChild variant="outline" size="sm">
                <a href={portfolio.cvUrl} target="_blank" rel="noopener noreferrer">
                  <Download className="h-3.5 w-3.5 mr-1" /> PDF uploadé
                </a>
              </Button>
            )}
            <PrintButton />
          </div>
        </div>

        {portfolio.cvVisibility === "private" && (
          <div className="no-print rounded-lg border border-orange-500/30 bg-orange-500/10 p-3 text-sm mb-4">
            ⚠️ Ce CV est privé — visible uniquement par vous et les admins.
          </div>
        )}

        {cvData ? (
          <div className="cv-print-wrapper bg-white">
            <CvPreview data={cvData} template={(portfolio.cvTemplate as "modern" | "minimal") || "modern"} />
          </div>
        ) : portfolio.cvUrl ? (
          <div className="bg-white p-8 rounded-lg">
            <p className="text-sm text-muted-foreground mb-3">
              Ce portfolio utilise un CV uploadé en PDF.
            </p>
            <iframe
              src={portfolio.cvUrl}
              className="w-full h-[800px] rounded border"
              title="CV PDF"
            />
          </div>
        ) : (
          <div className="bg-white p-12 rounded-lg text-center">
            <p className="text-lg font-medium mb-2">Aucun CV publié</p>
            <p className="text-sm text-muted-foreground">
              {isOwner
                ? "Créez votre CV depuis votre espace personnel."
                : "Cet étudiant n'a pas encore publié son CV."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}