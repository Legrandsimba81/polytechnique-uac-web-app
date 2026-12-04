"use client";

import { useState, useTransition } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { ratePortfolio } from "@/app/profil/portfolio/actions";

export function RatingStars({
  portfolioId,
  average,
  count,
  myRating,
  canRate,
  isAuthenticated,
}: {
  portfolioId: string;
  average: number;
  count: number;
  myRating: number | null;
  canRate: boolean;
  isAuthenticated: boolean;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const [rating, setRating] = useState<number | null>(myRating);
  const [avg, setAvg] = useState(average);
  const [total, setTotal] = useState(count);
  const [pending, start] = useTransition();

  const display = hover ?? rating ?? Math.round(avg);

  function handle(v: number) {
    if (!isAuthenticated) {
      window.location.href = "/login";
      return;
    }
    if (!canRate) return;

    // Optimistic
    const prevRating = rating;
    const prevAvg = avg;
    const prevTotal = total;

    const isNew = prevRating === null;
    const newSum = avg * total - (prevRating ?? 0) + v;
    const newTotal = isNew ? total + 1 : total;
    const newAvg = newTotal > 0 ? newSum / newTotal : 0;

    setRating(v);
    setAvg(newAvg);
    setTotal(newTotal);

    start(async () => {
      try {
        await ratePortfolio(portfolioId, v);
      } catch (err) {
        console.error(err);
        setRating(prevRating);
        setAvg(prevAvg);
        setTotal(prevTotal);
      }
    });
  }

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((v) => (
          <button
            key={v}
            type="button"
            disabled={pending || !canRate}
            onMouseEnter={() => canRate && setHover(v)}
            onMouseLeave={() => setHover(null)}
            onClick={() => handle(v)}
            className={cn(
              "transition",
              canRate ? "cursor-pointer" : "cursor-default"
            )}
            aria-label={`Noter ${v} sur 5`}
          >
            <Star
              className={cn(
                "h-5 w-5",
                v <= display
                  ? "fill-amber-400 text-amber-400"
                  : "text-muted-foreground/40"
              )}
            />
          </button>
        ))}
      </div>
      <span className="text-sm text-muted-foreground">
        {avg > 0 ? avg.toFixed(1) : "—"} · {total}{" "}
        {total <= 1 ? "avis" : "avis"}
      </span>
    </div>
  );
}