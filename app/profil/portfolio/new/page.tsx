import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PORTFOLIO_ROLES } from "@/lib/portfolio";
import { Button } from "@/components/ui/button";
import { CreatePortfolioButton } from "./create-button";
import { Sparkles, Star, Eye, FileText, Share2 } from "lucide-react";

export const metadata = { title: "Créer mon portfolio" };
export const dynamic = "force-dynamic";

export default async function PortfolioNewPage() {
  const session = await auth();
  const user = session?.user as any;
  if (!user) redirect("/login?callbackUrl=/profil/portfolio/new");
  if (!PORTFOLIO_ROLES.includes(user.role)) redirect("/profil");

  // Si le portfolio existe déjà → rediriger vers l'édition
  const existing = await prisma.portfolio.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (existing) redirect("/profil/portfolio/edit");

  const features = [
    {
      icon: Star,
      title: "Notez et soyez noté",
      desc: "Recevez des notes de 1 à 5 étoiles de la communauté.",
    },
    {
      icon: Eye,
      title: "Visibilité maximale",
      desc: "Votre portfolio est indexable par Google et classé par note.",
    },
    {
      icon: FileText,
      title: "CV généré",
      desc: "Créez un CV professionnel à partir de vos expériences.",
    },
    {
      icon: Share2,
      title: "Partage facile",
      desc: "Copiez votre lien ou partagez sur WhatsApp et Facebook.",
    },
  ];

  return (
    <div className="container py-12 max-w-2xl space-y-8">
      {/* Hero */}
      <div className="text-center space-y-4">
        <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-primary/10">
          <Sparkles className="h-8 w-8 text-primary" />
        </div>
        <h1 className="text-3xl font-bold">Créez votre portfolio</h1>
        <p className="text-muted-foreground max-w-lg mx-auto">
          Votre vitrine personnelle pour mettre en avant vos projets, vos
          compétences et votre CV. Indexable par Google, partageable en un clic.
        </p>
      </div>

      {/* Features */}
      <div className="grid gap-4 sm:grid-cols-2">
        {features.map((f) => {
          const Icon = f.icon;
          return (
            <div
              key={f.title}
              className="rounded-xl border bg-card p-4 space-y-2"
            >
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Icon className="h-4 w-4 text-primary" />
                </div>
                <p className="font-semibold text-sm">{f.title}</p>
              </div>
              <p className="text-xs text-muted-foreground">{f.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Note sur l'URL */}
      <div className="rounded-lg border bg-muted/30 p-4 text-xs text-muted-foreground">
        <p>
          🔗 Votre portfolio sera accessible à une adresse du type{" "}
          <code className="text-foreground">
            /portfolio/prenom-nom
          </code>
          . Vous pourrez modifier cette adresse à tout moment.
        </p>
      </div>

      {/* Actions */}
      <div className="flex justify-center gap-3">
        <Button asChild variant="outline">
          <Link href="/profil">← Retour</Link>
        </Button>
        <CreatePortfolioButton />
      </div>
    </div>
  );
}