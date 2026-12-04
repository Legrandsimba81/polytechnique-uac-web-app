import Link from "next/link";
import { Star, Eye, Briefcase } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

export type PortfolioCardData = {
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
  _count: { works: number; ratings: number };
};

export function PortfolioCard({ portfolio }: { portfolio: PortfolioCardData }) {
  const name = portfolio.userName ?? "Étudiant";

  return (
    <Link
      href={`/portfolio/${portfolio.slug}`}
      className="group rounded-xl border bg-card overflow-hidden hover:shadow-lg transition flex flex-col"
    >
      <div className="relative h-32 bg-muted">
        {portfolio.coverImage ? (
          <img
            src={portfolio.coverImage}
            alt=""
            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary/20 to-primary/5" />
        )}
        <div className="absolute -bottom-8 left-4">
          <div className="rounded-full bg-background p-1 shadow">
            <Avatar
              name={name}
              src={portfolio.avatar ?? portfolio.userImage}
              size={64}
            />
          </div>
        </div>
      </div>

      <div className="p-4 pt-12 space-y-2 flex-1 flex flex-col">
        <h3 className="font-semibold group-hover:text-primary transition line-clamp-1">
          {name}
        </h3>
        {portfolio.headline && (
          <p className="text-xs text-muted-foreground line-clamp-2">
            {portfolio.headline}
          </p>
        )}
        {portfolio.skills.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {portfolio.skills.slice(0, 3).map((s) => (
              <Badge key={s} variant="outline" className="text-[10px]">
                {s}
              </Badge>
            ))}
            {portfolio.skills.length > 3 && (
              <Badge variant="outline" className="text-[10px]">
                +{portfolio.skills.length - 3}
              </Badge>
            )}
          </div>
        )}
        <div className="mt-auto pt-2 flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {portfolio.averageRating > 0
              ? portfolio.averageRating.toFixed(1)
              : "—"}{" "}
            ({portfolio.ratingCount})
          </span>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1">
              <Briefcase className="h-3 w-3" /> {portfolio._count.works}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="h-3 w-3" /> {portfolio.viewCount}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}