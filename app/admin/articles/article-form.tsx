"use client";

import { useState } from "react";
import { TiptapEditor } from "@/components/editor/tiptap-editor";
import { CloudinaryUploader } from "@/components/upload/cloudinary-uploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { slugify } from "@/lib/slug";
import { Upload } from "lucide-react";

type Category = { id: string; name: string };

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
    images: { id: string; url: string; caption: string | null }[];
  };
  isEdit?: boolean;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!initial?.slug);

  function handleTitle(v: string) {
    setTitle(v);
    if (!slugTouched) setSlug(slugify(v));
  }

  return (
    <form action={action} className="space-y-4 max-w-4xl">
      {isEdit && initial && (
        <input type="hidden" name="id" value={initial.id} />
      )}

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

      {/* Contenu */}
      <div className="space-y-1">
        <Label>Contenu</Label>
        <TiptapEditor name="content" defaultValue={initial?.content ?? ""} />
      </div>

      {/* Visuels (Cloudinary) */}
      <div className="space-y-3 pt-2 border-t">
        <h2 className="text-sm font-semibold flex items-center gap-1.5">
          <Upload className="h-4 w-4" />
          Visuels de l&apos;article
        </h2>

        <CloudinaryUploader
          name="coverImage"
          label="Image principale"
          multiple={false}
          folder="articles/covers"
          defaultValue={
            initial?.coverImage
              ? [{ url: initial.coverImage, publicId: "" }]
              : []
          }
          description="Format paysage recommandé (1200×630). Affichée en haut de l'article et dans la liste."
        />

        <CloudinaryUploader
          name="secondaryImages"
          label="Galerie d'images secondaires"
          multiple={true}
          maxFiles={10}
          folder="articles/gallery"
          defaultValue={
            initial?.images?.map((i) => ({ url: i.url, publicId: "" })) ?? []
          }
          description="Ces images apparaîtront à la fin de l'article dans une galerie."
        />
      </div>

      <Button type="submit" className="w-full">
        {isEdit ? "Enregistrer les modifications" : "Créer l'article"}
      </Button>
    </form>
  );
}