"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import { MoreVertical, Pencil, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updatePromotion, deletePromotion } from "../../actions";

export function PromotionActionsMenu({
  promotionId,
  promotionName,
}: {
  promotionId: string;
  promotionName: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [name, setName] = useState(promotionName);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const menuRef = useRef<HTMLDivElement>(null);

  // Fermer le menu au clic à l'extérieur
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  function handleEditSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      try {
        await updatePromotion(formData);
        setEditOpen(false);
      } catch (err: any) {
        setError(err?.message || "Erreur lors de la modification.");
      }
    });
  }

  function handleDeleteConfirm() {
    setError(null);
    startTransition(async () => {
      try {
        await deletePromotion(promotionId);
      } catch (err: any) {
        // Ignore l'erreur interne de redirection Next.js
        if (err?.digest?.startsWith("NEXT_REDIRECT")) return;
        setError(err?.message || "Impossible de supprimer la promotion.");
      }
    });
  }

  return (
    <>
      {/* Bouton 3 points + Dropdown */}
      <div className="relative" ref={menuRef}>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Actions de la promotion"
        >
          <MoreVertical className="h-5 w-5" />
        </Button>

        {menuOpen && (
          <div className="absolute right-0 mt-1 w-52 rounded-lg border bg-background p-1 shadow-lg z-30">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setName(promotionName);
                setError(null);
                setEditOpen(true);
              }}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-accent transition text-left"
            >
              <Pencil className="h-4 w-4 text-muted-foreground" />
              <span>Modifier le nom</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setError(null);
                setDeleteOpen(true);
              }}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-destructive hover:bg-destructive/10 transition text-left"
            >
              <Trash2 className="h-4 w-4" />
              <span>Supprimer la promotion</span>
            </button>
          </div>
        )}
      </div>

      {/* Modale Modifier le nom */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Modifier la promotion</h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="rounded p-1 hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <input type="hidden" name="id" value={promotionId} />
              <div className="space-y-1.5">
                <label className="text-sm font-medium">
                  Nom de la promotion
                </label>
                <Input
                  name="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: L1 Génie Informatique"
                  required
                  autoFocus
                />
              </div>

              {error && (
                <p className="text-xs text-destructive bg-destructive/10 p-2 rounded">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditOpen(false)}
                  disabled={isPending}
                >
                  Annuler
                </Button>
                <Button type="submit" disabled={isPending || !name.trim()}>
                  {isPending ? "Enregistrement..." : "Enregistrer"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modale Confirmer la suppression */}
      {deleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-destructive">
                Supprimer la promotion
              </h2>
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                className="rounded p-1 hover:bg-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm text-muted-foreground">
              Voulez-vous vraiment supprimer la promotion{" "}
              <span className="font-semibold text-foreground">
                {promotionName}
              </span>{" "}
              ? Cette action est irréversible.
            </p>

            {error && (
              <p className="text-xs text-destructive bg-destructive/10 p-2 rounded">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteOpen(false)}
                disabled={isPending}
              >
                Annuler
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleDeleteConfirm}
                disabled={isPending}
              >
                {isPending ? "Suppression..." : "Supprimer"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}