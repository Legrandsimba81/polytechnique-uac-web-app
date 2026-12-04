"use client";

import { useTransition } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createMyPortfolio } from "@/app/profil/portfolio/actions";

export function CreatePortfolioButton() {
  const [pending, start] = useTransition();

  return (
    <Button
      onClick={() =>
        start(async () => {
          await createMyPortfolio();
        })
      }
      disabled={pending}
    >
      {pending ? (
        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
      ) : (
        <Sparkles className="h-4 w-4 mr-2" />
      )}
      {pending ? "Création..." : "Créer mon portfolio"}
    </Button>
  );
}