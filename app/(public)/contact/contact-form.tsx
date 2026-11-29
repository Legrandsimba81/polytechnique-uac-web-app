"use client";

import { useState, useTransition } from "react";
import { Send, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { submitContactMessage } from "./actions";

export function ContactForm() {
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    const form = e.currentTarget;
    const fd = new FormData(form);

    start(async () => {
      const result = await submitContactMessage(fd);
      if (result.ok) {
        setSuccess(true);
        form.reset();
      } else {
        setError(result.error);
      }
    });
  }

  if (success) {
    return (
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-8 text-center space-y-3">
        <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
        <h3 className="text-lg font-semibold">Message envoyé !</h3>
        <p className="text-sm text-muted-foreground">
          Nous avons bien reçu votre message et vous répondrons dans les plus
          brefs délais.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSuccess(false)}
        >
          Envoyer un autre message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="name">Nom complet <span className="text-destructive">*</span></Label>
          <Input
            id="name"
            name="name"
            required
            disabled={pending}
            placeholder="Votre nom"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="email">Email <span className="text-destructive">*</span></Label>
          <Input
            id="email"
            name="email"
            type="email"
            required
            disabled={pending}
            placeholder="vous@exemple.com"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="phone">Téléphone (optionnel)</Label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            disabled={pending}
            placeholder="+243…"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="subject">Sujet <span className="text-destructive">*</span></Label>
          <Input
            id="subject"
            name="subject"
            required
            disabled={pending}
            placeholder="Objet de votre message"
          />
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="message">Message <span className="text-destructive">*</span></Label>
        <textarea
          id="message"
          name="message"
          required
          disabled={pending}
          minLength={10}
          rows={6}
          placeholder="Décrivez votre demande en quelques lignes…"
          className="w-full rounded-md border px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      {error && (
        <div className="flex gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        <Send className="h-4 w-4 mr-2" />
        {pending ? "Envoi en cours…" : "Envoyer le message"}
      </Button>

      <p className="text-xs text-muted-foreground">
        <span className="text-destructive">*</span> Champs obligatoires. Vos données ne sont utilisées que pour répondre
        à votre demande.
      </p>
    </form>
  );
}