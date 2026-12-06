"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DEPARTMENT_LABEL,
  PROJECT_TYPES,
  type ProjectDepartment,
} from "@/lib/innovations";

export function InnovationFilters({
  initialQ,
  initialDept,
  initialType,
  initialSort,
}: {
  initialQ: string;
  initialDept: string;
  initialType: string;
  initialSort: string;
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(initialQ);
  const [dept, setDept] = useState(initialDept);
  const [type, setType] = useState(initialType);
  const [sort, setSort] = useState(initialSort);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [, start] = useTransition();

  const activeFiltersCount = [
    q.trim() !== "",
    dept !== "ALL",
    type !== "ALL",
    sort !== "popular",
  ].filter(Boolean).length;

  function apply(
    next?: Partial<Record<string, string>>,
    closeMobile = false
  ) {
    const params = new URLSearchParams(sp.toString());
    const values = { q, dept, type, sort, ...next };
    for (const [k, v] of Object.entries(values)) {
      if (
        !v ||
        v === "ALL" ||
        (k === "sort" && v === "popular") ||
        (k === "q" && v === "")
      ) {
        params.delete(k);
      } else {
        params.set(k, v);
      }
    }
    if (closeMobile) {
      setMobileOpen(false);
    }
    start(() => router.push(`/innovation?${params.toString()}`));
  }

  function resetAll() {
    setQ("");
    setDept("ALL");
    setType("ALL");
    setSort("popular");
    setMobileOpen(false);
    start(() => router.push("/innovation"));
  }

  const availableTypes =
    dept === "ALL" ? [] : PROJECT_TYPES[dept as ProjectDepartment] ?? [];

  return (
    <div className="space-y-3">
      {/* Barre de contrôle mobile */}
      <div className="flex items-center justify-between gap-2 sm:hidden">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="flex-1 justify-center gap-2 h-10"
        >
          {mobileOpen ? (
            <>
              <X className="h-4 w-4" />
              Masquer les filtres
            </>
          ) : (
            <>
              <SlidersHorizontal className="h-4 w-4" />
              Filtres et recherche
              {activeFiltersCount > 0 && (
                <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                  {activeFiltersCount}
                </span>
              )}
            </>
          )}
        </Button>

        {activeFiltersCount > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={resetAll}
            className="h-10 text-xs text-muted-foreground"
          >
            Réinitialiser
          </Button>
        )}
      </div>

      {/* Panneau de filtres : masqué sur mobile tant que mobileOpen est false, toujours visible sur sm+ */}
      <div
        className={`${
          mobileOpen
            ? "flex rounded-xl border bg-card p-3.5 shadow-sm"
            : "hidden"
        } sm:flex flex-col gap-2.5 sm:flex-row sm:items-center sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none`}
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par titre, tag…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && apply(undefined, true)}
            className="pl-9 pr-8 h-10 bg-background"
          />
          {q && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                apply({ q: "" });
              }}
              aria-label="Effacer"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <select
          value={dept}
          onChange={(e) => {
            setDept(e.target.value);
            setType("ALL");
            apply({ dept: e.target.value, type: "ALL" });
          }}
          className="h-10 rounded-md border px-3 py-2 text-sm bg-background"
        >
          <option value="ALL">Tous les départements</option>
          {(Object.keys(DEPARTMENT_LABEL) as ProjectDepartment[]).map((d) => (
            <option key={d} value={d}>
              {DEPARTMENT_LABEL[d]}
            </option>
          ))}
        </select>

        {availableTypes.length > 0 && (
          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              apply({ type: e.target.value });
            }}
            className="h-10 rounded-md border px-3 py-2 text-sm bg-background"
          >
            <option value="ALL">Tous les types</option>
            {availableTypes.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        )}

        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            apply({ sort: e.target.value });
          }}
          className="h-10 rounded-md border px-3 py-2 text-sm bg-background"
        >
          <option value="popular">Plus appréciés</option>
          <option value="recent">Plus récents</option>
        </select>

        <Button
          onClick={() => apply(undefined, true)}
          type="button"
          className="h-10"
        >
          Rechercher
        </Button>
      </div>
    </div>
  );
}