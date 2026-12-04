"use client";

import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AiButton({
  label,
  onRun,
  title,
}: {
  label: string;
  onRun: () => Promise<{ ok: boolean; result?: string; error?: string }>;
  title?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  async function handle() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await onRun();
      if (res.ok && res.result) setResult(res.result);
      else setError(res.error ?? "Erreur");
    } catch {
      setError("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-1">
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={handle}
        disabled={loading}
        title={title ?? "Améliorer avec l'IA"}
        className="h-7 px-2 text-xs"
      >
        {loading ? (
          <Loader2 className="h-3 w-3 animate-spin mr-1" />
        ) : (
          <Sparkles className="h-3 w-3 mr-1 text-amber-500" />
        )}
        {label}
      </Button>
      {result && (
        <div className="rounded-md border bg-amber-50 dark:bg-amber-950/30 p-2 text-xs">
          <p className="whitespace-pre-wrap">{result}</p>
          <button
            type="button"
            onClick={() => navigator.clipboard?.writeText(result)}
            className="mt-1 text-[10px] text-muted-foreground underline"
          >
            Copier
          </button>
        </div>
      )}
      {error && <p className="text-[10px] text-destructive">{error}</p>}
    </div>
  );
}