"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, X } from "lucide-react";
import { SiteAgentPanel } from "./site-agent-panel";

// Routes où l'assistant ne doit PAS apparaître
const EXCLUDED_PREFIXES = [
  "/admin",
  "/profil",
  "/api",
  "/login",
  "/mon-espace",
];

export function SiteAgentButton({ aiEnabled }: { aiEnabled: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Cache le bouton sur les routes protégées
  if (EXCLUDED_PREFIXES.some((p) => pathname.startsWith(p))) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-4 right-4 z-40 h-12 w-12 rounded-full bg-primary text-primary-foreground shadow-lg hover:scale-105 transition flex items-center justify-center print:hidden"
        aria-label="Ouvrir l'assistant"
      >
        {open ? (
          <X className="h-5 w-5" />
        ) : (
          <MessageCircle className="h-5 w-5" />
        )}
      </button>
      <SiteAgentPanel
        open={open}
        onClose={() => setOpen(false)}
        aiEnabled={aiEnabled}
        currentPath={pathname}
      />
    </>
  );
}