"use client";

import { useEffect, useRef, useState } from "react";
import { X, Search, UserPlus, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { searchUsersForCollab } from "@/app/profil/projets/actions";

type UserResult = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  role: string;
};

export type CollaboratorItem = {
  userId: string;
  name: string | null;
  email: string | null;
  image: string | null;
  roleLabel: string;
};

export function CollaboratorsPicker({
  name = "collaborators",
  initial,
}: {
  name?: string;
  initial?: CollaboratorItem[];
}) {
  const [selected, setSelected] = useState<CollaboratorItem[]>(initial ?? []);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const users = await searchUsersForCollab(q);
        const selectedIds = new Set(selected.map((s) => s.userId));
        setResults(users.filter((u) => !selectedIds.has(u.id)));
        setOpen(true);
      } catch (err) {
        console.error("[collaborators] search failed:", err);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [query, selected]);

  function add(u: UserResult) {
    setSelected((prev) => [
      ...prev,
      {
        userId: u.id,
        name: u.name,
        email: u.email,
        image: u.image,
        roleLabel: "",
      },
    ]);
    setQuery("");
    setResults([]);
    setOpen(false);
  }

  function remove(userId: string) {
    setSelected((prev) => prev.filter((s) => s.userId !== userId));
  }

  function setRole(userId: string, roleLabel: string) {
    setSelected((prev) =>
      prev.map((s) => (s.userId === userId ? { ...s, roleLabel } : s))
    );
  }

  const serialized = JSON.stringify(
    selected.map((s) => ({ userId: s.userId, roleLabel: s.roleLabel || null }))
  );

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={serialized} />

      <div>
        <Label className="text-sm font-medium">
          Collaborateurs{" "}
          <span className="text-xs text-muted-foreground">(optionnel)</span>
        </Label>
        <p className="text-xs text-muted-foreground mb-2">
          Recherchez un étudiant inscrit par nom ou email pour l&apos;ajouter.
        </p>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un étudiant…"
            className="pl-9"
          />
          {loading && (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}

          {open && results.length > 0 && (
            <div className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border bg-popover shadow-md">
              {results.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => add(u)}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-accent"
                >
                  <Avatar name={u.name ?? u.email ?? "?"} src={u.image} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {u.name ?? "Sans nom"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                  </div>
                  <UserPlus className="h-4 w-4 text-muted-foreground" />
                </button>
              ))}
            </div>
          )}

          {open && query.trim().length >= 2 && results.length === 0 && !loading && (
            <div className="absolute z-20 mt-1 w-full rounded-lg border bg-popover p-3 text-center text-sm text-muted-foreground shadow-md">
              Aucun utilisateur trouvé.
            </div>
          )}
        </div>
      </div>

      {selected.length > 0 && (
        <div className="space-y-2">
          {selected.map((c) => (
            <div
              key={c.userId}
              className="flex items-start gap-3 rounded-lg border bg-card p-2"
            >
              <Avatar name={c.name ?? c.email ?? "?"} src={c.image} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {c.name ?? "Sans nom"}
                </p>
                <Input
                  value={c.roleLabel}
                  onChange={(e) => setRole(c.userId, e.target.value)}
                  placeholder="Rôle (ex. Co-développeur, Designer 3D)"
                  className="mt-1 h-8 text-xs"
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => remove(c.userId)}
              >
                <X className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}