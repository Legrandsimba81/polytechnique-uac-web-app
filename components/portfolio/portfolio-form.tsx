"use client";

import { useState, useTransition } from "react";
import { AlertCircle, Loader2, Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { CloudinaryUploader } from "@/components/upload/cloudinary-uploader";
import { updatePortfolio } from "@/app/profil/portfolio/actions";

type WorkItem = {
  id?: string;
  title: string;
  description: string;
  imageUrl: string;
  externalUrl: string;
  projectId: string;
};

type ProjectOption = { id: string; title: string; slug: string };

type PortfolioInitial = {
  id: string;
  slug: string;
  headline: string | null;
  bio: string | null;
  avatar: string | null;
  coverImage: string | null;
  contactEmail: string | null;
  phone: string | null;
  location: string | null;
  website: string | null;
  github: string | null;
  linkedin: string | null;
  twitter: string | null;
  skills: string[];
  isPublic: boolean;
  works: {
    id: string;
    title: string;
    description: string | null;
    imageUrl: string | null;
    externalUrl: string | null;
    projectId: string | null;
    order: number;
  }[];
};

export function PortfolioForm({
  initial,
  projects,
}: {
  initial: PortfolioInitial;
  projects: ProjectOption[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, start] = useTransition();

  const [works, setWorks] = useState<WorkItem[]>(
    initial.works.map((w) => ({
      id: w.id,
      title: w.title,
      description: w.description ?? "",
      imageUrl: w.imageUrl ?? "",
      externalUrl: w.externalUrl ?? "",
      projectId: w.projectId ?? "",
    }))
  );

  function addWork() {
    setWorks((p) => [
      ...p,
      { title: "", description: "", imageUrl: "", externalUrl: "", projectId: "" },
    ]);
  }

  function removeWork(i: number) {
    setWorks((p) => p.filter((_, idx) => idx !== i));
  }

  function patchWork(i: number, patch: Partial<WorkItem>) {
    setWorks((p) => p.map((w, idx) => (idx === i ? { ...w, ...patch } : w)));
  }

  function moveWork(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= works.length) return;
    setWorks((p) => {
      const copy = [...p];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  }

  function handleSubmit(formData: FormData) {
    setError(null);
    formData.set("works", JSON.stringify(works));

    start(async () => {
      try {
        await updatePortfolio(formData);
      } catch (err) {
        if (
          err &&
          typeof err === "object" &&
          "digest" in err &&
          typeof (err as { digest?: unknown }).digest === "string" &&
          (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
        ) {
          throw err;
        }
        setError(err instanceof Error ? err.message : "Une erreur est survenue.");
      }
    });
  }

  const avatarDefault = initial.avatar
    ? [{ url: initial.avatar, publicId: "" }]
    : [];
  const coverDefault = initial.coverImage
    ? [{ url: initial.coverImage, publicId: "" }]
    : [];

  return (
    <form
      action={handleSubmit}
      className="space-y-6 rounded-xl border bg-card p-6"
    >
      <input type="hidden" name="id" value={initial.id} />

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Visibilité */}
      <div className="flex items-center justify-between rounded-lg border p-3">
        <div>
          <Label htmlFor="isPublic" className="text-sm font-medium">
            Portfolio public
          </Label>
          <p className="text-xs text-muted-foreground">
            Visible sur /portfolios, partageable et indexable par Google.
          </p>
        </div>
        <input
          type="checkbox"
          id="isPublic"
          name="isPublic"
          defaultChecked={initial.isPublic}
          className="h-4 w-4 rounded border"
        />
      </div>

      {/* Slug */}
      <div className="space-y-1.5">
        <Label htmlFor="slug">
          URL publique <span className="text-destructive">*</span>
        </Label>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            /portfolio/
          </span>
          <Input
            id="slug"
            name="slug"
            defaultValue={initial.slug}
            pattern="[a-z0-9-]+"
            required
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Minuscules, chiffres et tirets uniquement.
        </p>
      </div>

      {/* Headline */}
      <div className="space-y-1.5">
        <Label htmlFor="headline">Accroche</Label>
        <Input
          id="headline"
          name="headline"
          defaultValue={initial.headline ?? ""}
          placeholder="Étudiant en Génie Informatique — L3, passionné de 3D"
          maxLength={120}
        />
      </div>

      {/* Bio */}
      <div className="space-y-1.5">
        <Label htmlFor="bio">Bio</Label>
        <textarea
          id="bio"
          name="bio"
          rows={5}
          defaultValue={initial.bio ?? ""}
          maxLength={2000}
          className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          placeholder="Présente-toi en quelques phrases : ton parcours, tes centres d'intérêt, tes objectifs."
        />
      </div>

      {/* Images */}
      <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t">
        <CloudinaryUploader
          name="avatar"
          label="Photo de profil"
          multiple={false}
          folder="portfolios/avatars"
          defaultValue={avatarDefault}
          description="Format carré recommandé (400×400)."
        />
        <CloudinaryUploader
          name="coverImage"
          label="Image de couverture"
          multiple={false}
          folder="portfolios/covers"
          defaultValue={coverDefault}
          description="Format paysage recommandé (1600×500)."
        />
      </div>

      {/* Contact */}
      <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t">
        <Field id="contactEmail" label="Email de contact" type="email" value={initial.contactEmail} />
        <Field id="phone" label="Téléphone" value={initial.phone} />
        <Field id="location" label="Localisation" value={initial.location} placeholder="Kinshasa, RDC" />
        <Field id="website" label="Site web" type="url" value={initial.website} placeholder="https://..." />
      </div>

      {/* Réseaux */}
      <div className="grid gap-4 sm:grid-cols-3 pt-2 border-t">
        <Field id="github" label="GitHub" type="url" value={initial.github} placeholder="https://github.com/..." />
        <Field id="linkedin" label="LinkedIn" type="url" value={initial.linkedin} />
        <Field id="twitter" label="Twitter / X" type="url" value={initial.twitter} />
      </div>

      {/* Compétences */}
      <div className="space-y-1.5 pt-2 border-t">
        <Label htmlFor="skills">Compétences</Label>
        <Input
          id="skills"
          name="skills"
          defaultValue={initial.skills.join(", ")}
          placeholder="React, Next.js, Python, AutoCAD, Design 3D..."
        />
        <p className="text-xs text-muted-foreground">
          Séparez par des virgules.
        </p>
      </div>

      {/* Oeuvres */}
      <div className="space-y-3 pt-2 border-t">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Oeuvres / Réalisations</h2>
          <Button type="button" size="sm" variant="outline" onClick={addWork}>
            <Plus className="h-3.5 w-3.5 mr-1" /> Ajouter
          </Button>
        </div>
        {works.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Aucune oeuvre. Cliquez sur « Ajouter » pour en créer une.
          </p>
        )}
        {works.map((w, i) => (
          <div key={i} className="rounded-lg border bg-muted/20 p-3 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                #{i + 1}
              </span>
              <div className="ml-auto flex gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => moveWork(i, -1)}
                  disabled={i === 0}
                >
                  ↑
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => moveWork(i, 1)}
                  disabled={i === works.length - 1}
                >
                  ↓
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => removeWork(i)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Titre *</Label>
                <Input
                  value={w.title}
                  onChange={(e) => patchWork(i, { title: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Lien externe</Label>
                <Input
                  type="url"
                  value={w.externalUrl}
                  onChange={(e) => patchWork(i, { externalUrl: e.target.value })}
                  placeholder="https://..."
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Description</Label>
              <textarea
                rows={2}
                value={w.description}
                onChange={(e) => patchWork(i, { description: e.target.value })}
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Image (URL Cloudinary)</Label>
                <Input
                  value={w.imageUrl}
                  onChange={(e) => patchWork(i, { imageUrl: e.target.value })}
                  placeholder="https://res.cloudinary.com/..."
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Projet lié (optionnel)</Label>
                <select
                  value={w.projectId}
                  onChange={(e) => patchWork(i, { projectId: e.target.value })}
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                >
                  <option value="">— Aucun —</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end pt-4 border-t">
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isPending ? "Enregistrement..." : "Enregistrer le portfolio"}
        </Button>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  type = "text",
  value,
  placeholder,
}: {
  id: string;
  label: string;
  type?: string;
  value: string | null;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
      <Input
        id={id}
        name={id}
        type={type}
        defaultValue={value ?? ""}
        placeholder={placeholder}
      />
    </div>
  );
}