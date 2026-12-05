"use client";

import { useState } from "react";
import { TiptapEditor } from "@/components/editor/tiptap-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CloudinaryUploader,
  type UploadedImage,
} from "@/components/upload/cloudinary-uploader";
import { slugify } from "@/lib/slug";

type Category = { id: string; name: string };
type ExistingImage = { id: string; url: string; caption: string | null };

export function ArticleForm({
  categories,
  action,
  initial,
  isEdit = false,
}: {
  categories: Category[];
  action: (formData: FormData) => void | Promise<void>;
  initial?: {
    id: string;
    title: string;
    slug: string;
    excerpt: string | null;
    content: string;
    coverImage: string | null;
    categoryId: string | null;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
    images: ExistingImage[];
  };
  isEdit?: boolean;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!initial?.slug);

  // ── Conversion des images existantes au format CloudinaryUploader ──
  const initialCover: UploadedImage[] = initial?.coverImage
    ? [{ url: initial.coverImage, publicId: "" }]
    : [];

  const initialGallery: UploadedImage[] = (initial?.images ?? []).map((img) => ({
    url: img.url,
    publicId: "", // non stocké en DB → suppression gérée côté serveur via l'URL
  }));

  // Dossier Cloudinary groupé par article (organisation côté dashboard)
  const articleFolder = initial?.id ?? "drafts";

  function handleTitle(v: string) {
    setTitle(v);
    if (!slugTouched) setSlug(slugify(v));
  }

  return (
    <form action={action} className="space-y-4 max-w-4xl">
      {isEdit && initial && (
        <input type="hidden" name="id" value={initial.id} />
      )}

      {/* ─── Titre ─── */}
      <div className="space-y-1">
        <Label htmlFor="title">Titre</Label>
        <Input
          id="title"
          name="title"
          value={title}
          onChange={(e) => handleTitle(e.target.value)}
          required
          placeholder="Titre de l'article"
        />
      </div>

      {/* ─── Slug ─── */}
      <div className="space-y-1">
        <Label htmlFor="slug">Slug (URL)</Label>
        <Input
          id="slug"
          name="slug"
          value={slug}
          onChange={(e) => {
            setSlug(e.target.value);
            setSlugTouched(true);
          }}
          required
        />
        <p className="text-xs text-muted-foreground">
          /articles/<strong>{slug || "…"}</strong>
        </p>
      </div>

      {/* ─── Résumé ─── */}
      <div className="space-y-1">
        <Label htmlFor="excerpt">Résumé (optionnel)</Label>
        <textarea
          id="excerpt"
          name="excerpt"
          defaultValue={initial?.excerpt ?? ""}
          placeholder="Court résumé affiché dans la liste"
          className="w-full rounded-md border px-3 py-2 text-sm min-h-16 bg-background"
        />
      </div>

      {/* ─── Catégorie + Statut ─── */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="categoryId">Catégorie</Label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={initial?.categoryId ?? ""}
            className="flex h-10 w-full rounded-md border px-3 py-2 text-sm bg-background"
          >
            <option value="">— Aucune —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="status">Statut</Label>
          <select
            id="status"
            name="status"
            defaultValue={initial?.status ?? "DRAFT"}
            className="flex h-10 w-full rounded-md border px-3 py-2 text-sm bg-background"
          >
            <option value="DRAFT">Brouillon</option>
            <option value="PUBLISHED">Publié</option>
            <option value="ARCHIVED">Archivé</option>
          </select>
        </div>
      </div>

      {/* ─── Image de couverture (Cloudinary, single) ─── */}
      <CloudinaryUploader
        name="coverImage"
        label="Image de couverture"
        multiple={false}
        folder={`articles/${articleFolder}/cover`}
        defaultValue={initialCover}
        description="Image principale de l'article (JPEG, PNG, WebP, GIF · 5 Mo max)."
      />

      {/* ─── Contenu ─── */}
      <div className="space-y-1">
        <Label>Contenu</Label>
        <TiptapEditor name="content" defaultValue={initial?.content ?? ""} />
      </div>

      {/* ─── Galerie d'images secondaires (Cloudinary, multiple) ─── */}
      <CloudinaryUploader
        name="secondaryImages"
        label="Images secondaires"
        multiple={true}
        maxFiles={10}
        folder={`articles/${articleFolder}/gallery`}
        defaultValue={initialGallery}
        description="Affichées à la fin de l'article en galerie (jusqu'à 10 images)."
      />

      <Button type="submit" className="w-full">
        {isEdit ? "Enregistrer les modifications" : "Créer l'article"}
      </Button>
    </form>
  );
}