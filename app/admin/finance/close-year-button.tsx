"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, Lock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { closeAcademicYear } from "./actions";

export function CloseYearButton({ yearLabel }: { yearLabel: string }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    start(async () => {
      try {
        await closeAcademicYear(fd);
      } catch (err: any) {
        setError(err?.message ?? "Erreur lors de la clôture.");
      }
    });
  }

  if (!open) {
    return (
      <Button
        type="button"
        variant="destructive"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <Lock className="h-3.5 w-3.5 mr-1" />
        Clôturer l'année
      </Button>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={() => !pending && setOpen(false)}
    >
      <div
        className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-6 w-6 text-destructive shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="font-semibold text-lg">
              Clôturer l'année {yearLabel}
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              Tous les mois, contributions et dépenses de cette année seront
              archivés. Ils ne pourront plus être modifiés.
            </p>
          </div>
          <button
            type="button"
            onClick={() => !pending && setOpen(false)}
            disabled={pending}
            className="rounded-md p-1 hover:bg-accent"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-lg border border-orange-500/30 bg-orange-500/5 p-3 text-sm space-y-1">
          <p className="font-medium text-orange-700 dark:text-orange-400">
            Ce qui sera conservé :
          </p>
          <ul className="text-xs text-muted-foreground list-disc list-inside">
            <li>Promotions, départements et étudiants</li>
            <li>Historique des paiements dans les archives</li>
          </ul>
          <p className="font-medium text-orange-700 dark:text-orange-400 pt-1">
            Ce qui redémarre à zéro :
          </p>
          <ul className="text-xs text-muted-foreground list-disc list-inside">
            <li>Compteurs (collecté, dépenses, caisse)</li>
            <li>Cotisations et dettes visibles dans l'année active</li>
          </ul>
        </div>

        <form onSubmit={onSubmit} className="space-y-3">
          <input type="hidden" name="confirmLabel" value={confirm} />
          <div className="space-y-1">
            <Label htmlFor="confirm" className="text-sm">
              Tapez{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">
                {yearLabel}
              </code>{" "}
              pour confirmer
            </Label>
            <Input
              id="confirm"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder={yearLabel}
              disabled={pending}
              autoFocus
              autoComplete="off"
            />
          </div>

          {error && (
            <p className="text-xs text-destructive">{error}</p>
          )}

          <div className="flex gap-2">
            <Button
              type="submit"
              variant="destructive"
              className="flex-1"
              disabled={pending || confirm !== yearLabel}
            >
              {pending ? "Clôture en cours…" : "Confirmer la clôture"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Annuler
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}