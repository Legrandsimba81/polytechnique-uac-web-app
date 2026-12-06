"use client";

import { useTransition } from "react";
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
      {pending ? "Création..." : "Créer mon portfolio"}
    </Button>
  );
}