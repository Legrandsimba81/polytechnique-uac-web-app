// components/portfolio/portfolio-card.tsx
import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Star, Eye, Briefcase, BadgeCheck } from "lucide-react";

interface PortfolioCardProps {
  portfolio: {
    slug: string;
    headline: string | null;
    avatar: string | null;
    coverImage: string | null;
    averageRating: number;
    ratingCount: number;
    viewCount: number;
    skills: string[];
    userName: string | null;
    userImage: string | null;
    _count: {
      works: number;
      ratings: number;
    };
  };
}

export function PortfolioCard({ portfolio }: PortfolioCardProps) {
  const name = portfolio.userName ?? "Étudiant";
  const avatarSrc = portfolio.avatar ?? portfolio.userImage;

  return (
    <Link
      href={`/portfolio/${portfolio.slug}`}
      className="group rounded-xl border bg-card overflow-hidden hover:shadow-md hover:border-primary/40 transition-all flex flex-col"
    >
      {/* 1. Photo de couverture seule en haut */}
      <div className="h-24 sm:h-36 w-full bg-muted overflow-hidden border-b shrink-0">
        {portfolio.coverImage ? (
          <img
            src={portfolio.coverImage}
            alt={`Couverture de ${name}`}
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary/20 via-primary/10 to-muted" />
        )}
      </div>

      {/* 2. Contenu sous la couverture (photo de profil non superposée) */}
      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-2">
          {/* Ligne profil : Avatar à gauche + Nom & Badge bleu à droite */}
          <div className="flex items-center gap-2.5">
            <div className="shrink-0">
              <Avatar name={name} src={avatarSrc} size={40} />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <h2 className="font-semibold text-sm sm:text-base truncate group-hover:text-primary transition-colors">
                  {name}
                </h2>
                <BadgeCheck className="h-4 w-4 shrink-0 text-blue-500 fill-blue-500 [&>path:last-child]:stroke-white" />
              </div>

              {/* Note / Étoiles */}
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400 shrink-0" />
                <span className="font-medium text-foreground">
                  {portfolio.averageRating > 0
                    ? portfolio.averageRating.toFixed(1)
                    : "0.0"}
                </span>
                <span>({portfolio.ratingCount})</span>
              </div>
            </div>
          </div>

          {/* Accroche */}
          {portfolio.headline && (
            <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 leading-snug">
              {portfolio.headline}
            </p>
          )}
        </div>

        {/* Bas de carte : Compétences + Stats */}
        <div className="space-y-2.5 pt-1">
          {portfolio.skills.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {portfolio.skills.slice(0, 2).map((skill) => (
                <Badge
                  key={skill}
                  variant="secondary"
                  className="text-[10px] sm:text-xs font-normal px-1.5 sm:px-2 py-0.5 max-w-[95px] sm:max-w-[130px] truncate"
                >
                  {skill}
                </Badge>
              ))}
              {portfolio.skills.length > 2 && (
                <Badge
                  variant="outline"
                  className="text-[10px] sm:text-xs font-normal px-1.5 py-0.5"
                >
                  +{portfolio.skills.length - 2}
                </Badge>
              )}
            </div>
          )}

          <div className="pt-2 border-t flex items-center justify-between text-[11px] sm:text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Briefcase className="h-3 w-3 shrink-0" />
              {portfolio._count.works}{" "}
              <span className="hidden sm:inline">
                {portfolio._count.works > 1 ? "réalisations" : "réalisation"}
              </span>
            </span>
            <span className="flex items-center gap-1">
              <Eye className="h-3 w-3 shrink-0" />
              {portfolio.viewCount}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}