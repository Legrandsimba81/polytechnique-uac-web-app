import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { ensureSitePagesSeeded } from "@/lib/settings";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ key: string }>;
}): Promise<Metadata> {
  const { key } = await params;
  const page = await prisma.sitePage.findUnique({ where: { key } });
  if (!page) return { title: "Page introuvable" };

  return {
    title: page.title,
    description: page.title,
    alternates: { canonical: `${BASE_URL}/pages/${page.key}` },
    openGraph: {
      title: page.title,
      description: page.title,
      url: `${BASE_URL}/pages/${page.key}`,
    },
  };
}

export async function generateStaticParams() {
  await ensureSitePagesSeeded();
  const pages = await prisma.sitePage.findMany({ select: { key: true } });
  return pages.map((p) => ({ key: p.key }));
}

export default async function SitePagePage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;

  const page = await prisma.sitePage.findUnique({ where: { key } });
  if (!page) notFound();

  return (
    <div className="container py-12 max-w-3xl">
      <Button asChild variant="ghost" size="sm" className="mb-6">
        <Link href="/">
          <ArrowLeft className="h-3.5 w-3.5 mr-1" />
          Retour à l&apos;accueil
        </Link>
      </Button>

      <article className="space-y-6">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
          {page.title}
        </h1>

        <div
          className="prose prose-neutral dark:prose-invert max-w-none"
          dangerouslySetInnerHTML={{ __html: page.content }}
        />

        <div className="pt-6 border-t text-xs text-muted-foreground">
          Dernière mise à jour :{" "}
          {page.updatedAt.toLocaleDateString("fr-FR", {
            day: "2-digit",
            month: "long",
            year: "numeric",
          })}
        </div>
      </article>
    </div>
  );
}