"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type Role = "FINANCE" | "ADMIN" | "SUPER_ADMIN";

// ─── Mapping des routes vers les titres + breadcrumbs ───
type RouteInfo = {
  title: string;
  parent?: { label: string; href: string };
};

function getRouteInfo(pathname: string): RouteInfo {
  // Match exact
  const exact: Record<string, RouteInfo> = {
    "/admin": { title: "Dashboard" },
    "/admin/articles": { title: "Articles" },
    "/admin/articles/new": {
      title: "Nouvel article",
      parent: { label: "Articles", href: "/admin/articles" },
    },
    "/admin/comite": { title: "Comité" },
    "/admin/innovation": { title: "Innovation" },
    "/admin/finance": { title: "Tableau de bord" },
    "/admin/finance/months": {
      title: "Mois",
      parent: { label: "Finance", href: "/admin/finance" },
    },
    "/admin/finance/promotions": {
      title: "Promotions",
      parent: { label: "Finance", href: "/admin/finance" },
    },
    "/admin/finance/contributions": {
      title: "Contributions",
      parent: { label: "Finance", href: "/admin/finance" },
    },
    "/admin/finance/depenses": {
      title: "Dépenses",
      parent: { label: "Finance", href: "/admin/finance" },
    },
    "/admin/utilisateurs": { title: "Utilisateurs" },
    "/admin/parametres": { title: "Paramètres" },
  };

  if (exact[pathname]) return exact[pathname];

  // Routes dynamiques
  if (/^\/admin\/articles\/[^/]+\/edit$/.test(pathname)) {
    return {
      title: "Modifier l'article",
      parent: { label: "Articles", href: "/admin/articles" },
    };
  }
  if (/^\/admin\/comite\/[^/]+$/.test(pathname)) {
    return {
      title: "Détails du comité",
      parent: { label: "Comité", href: "/admin/comite" },
    };
  }
  if (pathname.startsWith("/admin/finance/contributions/")) {
    return {
      title: "Détail contribution",
      parent: { label: "Contributions", href: "/admin/finance/contributions" },
    };
  }
  if (pathname.startsWith("/admin/finance/promotions/")) {
    return {
      title: "Détail promotion",
      parent: { label: "Promotions", href: "/admin/finance/promotions" },
    };
  }

  // Fallback : premier segment
  return { title: pathname.split("/").filter(Boolean).pop() ?? "Admin" };
}

export function AdminTopbar({ role }: { role: Role }) {
  const pathname = usePathname();
  const { title, parent } = getRouteInfo(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur md:px-6">
      {/* Breadcrumb + titre */}
      <div className="flex min-w-0 items-center gap-2">
        {parent ? (
          <>
            <Link
              href={parent.href}
              className="hidden text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline"
            >
              {parent.label}
            </Link>
            <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground sm:inline" />
            <h1 className="truncate text-sm font-semibold sm:text-base">
              {title}
            </h1>
          </>
        ) : (
          <h1 className="truncate text-sm font-semibold sm:text-base">
            {title}
          </h1>
        )}
      </div>

      {/* Actions à droite */}
      <div className="flex shrink-0 items-center gap-2">
        <Badge variant="outline" className="hidden font-mono text-xs sm:inline-flex">
          {role}
        </Badge>
        <Button asChild variant="ghost" size="sm">
          <Link href="/" title="Retour au site">
            <Home className="h-4 w-4" />
            <span className="ml-1.5 hidden sm:inline">Site</span>
          </Link>
        </Button>
      </div>
    </header>
  );
}