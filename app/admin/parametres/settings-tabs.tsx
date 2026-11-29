"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Settings,
  Mail,
  Share2,
  FileText,
  Tag,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "general", label: "Général", icon: Settings },
  { key: "contact", label: "Contact", icon: Mail },
  { key: "social", label: "Réseaux sociaux", icon: Share2 },
  { key: "pages", label: "Pages du site", icon: FileText },
  { key: "categories", label: "Catégories", icon: Tag },
  { key: "system", label: "Système", icon: Info },
] as const;

export function SettingsTabs() {
  const sp = useSearchParams();
  const current = sp.get("tab") ?? "general";

  return (
    <nav className="flex flex-wrap gap-2 border-b pb-2">
      {TABS.map((t) => {
        const Icon = t.icon;
        const active = current === t.key;
        return (
          <Link
            key={t.key}
            href={`/admin/parametres?tab=${t.key}`}
            className={cn(
              "inline-flex items-center gap-2 rounded-t-md border-b-2 px-4 py-2 text-sm font-medium transition",
              active
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted"
            )}
          >
            <Icon className="h-4 w-4" />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}