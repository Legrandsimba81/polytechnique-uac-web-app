// components/portfolio/portfolios-search-section.tsx
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Search, X, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PortfolioSearchBar } from "./portfolio-search-bar";

export function PortfoliosSearchSection({
  q,
  canCreate,
}: {
  q?: string;
  canCreate: boolean;
}) {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  // Referme la barre mobile dès que les résultats / searchParams changent après soumission
  useEffect(() => {
    setMobileSearchOpen(false);
  }, [q]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Portfolios</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Découvrez les étudiants de la faculté, classés par note de la
            communauté.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Bouton loupe visible uniquement sur mobile */}
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="sm:hidden h-10 w-10 rounded-lg"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label="Ouvrir la recherche"
          >
            {mobileSearchOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Search className="h-4 w-4" />
            )}
          </Button>

          {canCreate && (
            <Button asChild className="h-10 rounded-lg">
              <Link href="/profil/portfolio/edit">
                <UserPlus className="h-4 w-4 mr-1.5" /> Mon portfolio
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Barre de recherche : toujours visible sur sm+, uniquement quand ouverte sur mobile */}
      <div className={mobileSearchOpen ? "block" : "hidden sm:block"}>
        <PortfolioSearchBar
          defaultValue={q ?? ""}
          mobileOpen={mobileSearchOpen}
          onMobileClose={() => setMobileSearchOpen(false)}
        />
      </div>

      {/* Indicateur de filtre actif */}
      {q && q.trim() && (
        <div className="flex items-center justify-between rounded-lg border bg-muted/40 px-3.5 py-2 text-sm">
          <span className="text-muted-foreground">
            Résultats pour{" "}
            <strong className="text-foreground">« {q.trim()} »</strong>
          </span>
          <Link
            href="/portfolio"
            className="text-xs font-medium text-primary hover:underline"
          >
            Réinitialiser
          </Link>
        </div>
      )}
    </div>
  );
}