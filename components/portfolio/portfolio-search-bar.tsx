// components/portfolio/portfolio-search-bar.tsx
"use client";

import { useState, useEffect } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function PortfolioSearchBar({
  defaultValue = "",
  mobileOpen,
  onMobileClose,
}: {
  defaultValue?: string;
  mobileOpen: boolean;
  onMobileClose: () => void;
}) {
  const [value, setValue] = useState(defaultValue);

  useEffect(() => {
    setValue(defaultValue);
  }, [defaultValue]);

  return (
    <form
      method="GET"
      onSubmit={() => {
        onMobileClose();
      }}
      className="flex flex-col sm:flex-row gap-2"
    >
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          name="q"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Rechercher par nom, compétence..."
          className="pl-9 pr-9 h-10 rounded-lg bg-card"
          autoFocus={mobileOpen}
        />
        {value && (
          <button
            type="button"
            onClick={() => setValue("")}
            aria-label="Effacer la recherche"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <Button type="submit" className="h-10 px-5 rounded-lg">
        Rechercher
      </Button>
    </form>
  );
}