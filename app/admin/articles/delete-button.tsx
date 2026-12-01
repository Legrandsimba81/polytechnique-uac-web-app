"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteArticle } from "./actions"; // chemin correct

export function DeleteArticleButton({
  id,
  title,
}: {
  id: string;
  title: string;
}) {
  const [pending, start] = useTransition();

  function onClick() {
    const ok = window.confirm(
      `Supprimer définitivement "${title}" ?\n\nCette action est irréversible.`
    );
    if (!ok) return;

    start(async () => {
      await deleteArticle(id);
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onClick}
      disabled={pending}
    >
      <Trash2 className="h-4 w-4 mr-1 text-destructive" />
      {pending ? "Suppression…" : "Supprimer"}
    </Button>
  );
}