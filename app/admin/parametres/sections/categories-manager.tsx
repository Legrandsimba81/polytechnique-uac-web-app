"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  createCategory,
  updateCategory,
  deleteCategory,
} from "../actions";
import { slugify } from "@/lib/slug";

type Category = {
  id: string;
  name: string;
  slug: string;
  color: string | null;
  displayOrder: number;
  _count: { articles: number };
};

export function CategoriesManager({ categories }: { categories: Category[] }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [showNew, setShowNew] = useState(false);

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    start(async () => {
      try {
        await createCategory(fd);
        setShowNew(false);
        setNewName("");
        setNewSlug("");
        (e.target as HTMLFormElement).reset();
      } catch (err: any) {
        setError(err?.message ?? "Erreur");
      }
    });
  }

  function handleUpdate(e: React.FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    fd.append("id", id);
    start(async () => {
      try {
        await updateCategory(fd);
      } catch (err: any) {
        setError(err?.message ?? "Erreur");
      }
    });
  }

  function handleDelete(cat: Category) {
    if (
      !confirm(
        `Supprimer la catégorie "${cat.name}" ?\n\n${cat._count.articles} article(s) l'utilisent.`
      )
    )
      return;
    setError(null);
    start(async () => {
      try {
        await deleteCategory(cat.id);
      } catch (err: any) {
        setError(err?.message ?? "Erreur");
      }
    });
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-2 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {!showNew && (
        <Button onClick={() => setShowNew(true)}>
          <Plus className="h-4 w-4 mr-1" />
          Nouvelle catégorie
        </Button>
      )}

      {showNew && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Créer une catégorie</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1">
                <Label className="text-xs">Nom</Label>
                <Input
                  name="name"
                  required
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    setNewSlug(slugify(e.target.value));
                  }}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Slug</Label>
                <Input
                  name="slug"
                  required
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Couleur</Label>
                <Input name="color" type="color" defaultValue="#3b82f6" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Ordre</Label>
                <Input name="displayOrder" type="number" defaultValue={0} />
              </div>
              <div className="flex gap-2 sm:col-span-4">
                <Button type="submit" disabled={pending}>
                  {pending ? "…" : "Créer"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowNew(false)}
                >
                  Annuler
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="rounded-lg border divide-y">
        {categories.length === 0 && (
          <p className="p-4 text-sm text-muted-foreground">
            Aucune catégorie.
          </p>
        )}
        {categories.map((cat) => (
          <form
            key={cat.id}
            onSubmit={(e) => handleUpdate(e, cat.id)}
            className="p-3 flex flex-col gap-2 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-2 flex-1">
              {cat.color && (
                <span
                  className="h-3 w-3 rounded-full shrink-0"
                  style={{ background: cat.color }}
                />
              )}
              <Input
                name="name"
                defaultValue={cat.name}
                className="max-w-xs"
                required
              />
              <Input
                name="slug"
                defaultValue={cat.slug}
                className="max-w-xs font-mono text-xs"
                required
              />
              <Input
                name="color"
                type="color"
                defaultValue={cat.color ?? "#3b82f6"}
                className="w-14 shrink-0"
              />
              <Input
                name="displayOrder"
                type="number"
                defaultValue={cat.displayOrder}
                className="w-16 shrink-0"
              />
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs">
                {cat._count.articles} article(s)
              </Badge>
              <Button type="submit" size="sm" variant="outline" disabled={pending}>
                OK
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => handleDelete(cat)}
                disabled={pending}
                title="Supprimer"
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          </form>
        ))}
      </div>
    </div>
  );
}