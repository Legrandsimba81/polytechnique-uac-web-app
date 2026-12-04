"use client";

import { Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CloudinaryUploader } from "@/components/upload/cloudinary-uploader";
import { TiptapEditor } from "@/components/editor/tiptap-editor";
import type { InitialProject } from "../types";


export function CommonFields({ initial }: { initial?: InitialProject }) {
  const tagsInitial = initial?.tags?.join(", ") ?? "";
  const coverDefault = initial?.coverImage
    ? [{ url: initial.coverImage, publicId: "" }]
    : [];
  const galleryDefault =
    initial?.images?.map((i) => ({ url: i.url, publicId: "" })) ?? [];

  return (
    <>
      {/* Résumé */}
      <div className="space-y-1.5">
        <Label htmlFor="excerpt">Résumé court (extrait)</Label>
        <Input
          id="excerpt"
          name="excerpt"
          defaultValue={initial?.excerpt ?? ""}
          placeholder="Une phrase ou deux pour résumer l'objectif du projet..."
        />
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <Label>
          Description détaillée <span className="text-destructive">*</span>
        </Label>
        <p className="text-xs text-muted-foreground">
          Contexte, méthodologie, outils utilisés, résultats. Utilisez la barre
          d&apos;outils pour la mise en forme.
        </p>
        <TiptapEditor name="content" defaultValue={initial?.content ?? ""} />
      </div>

      {/* Tags */}
      <div className="space-y-1.5">
        <Label htmlFor="tags">Mots-clés / Tags</Label>
        <Input
          id="tags"
          name="tags"
          defaultValue={tagsInitial}
          placeholder="Ex. iot, react, solaire (séparés par des virgules)"
        />
      </div>

      {/* Liens */}
      <div className="space-y-3 pt-2 border-t">
        <h2 className="text-sm font-semibold">Liens associés (optionnels)</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <LinkField id="githubUrl" label="Dépôt GitHub / Code source" placeholder="https://github.com/..." defaultValue={initial?.links?.github ?? ""} />
          <LinkField id="websiteUrl" label="Site web du projet" placeholder="https://..." defaultValue={initial?.links?.website ?? ""} />
          <LinkField id="demoUrl" label="Lien Démo live" placeholder="https://demo..." defaultValue={initial?.links?.demo ?? ""} />
          <LinkField id="videoUrl" label="Lien vidéo de présentation" placeholder="https://youtube.com/..." defaultValue={initial?.links?.video ?? ""} />
        </div>
      </div>

      {/* Images */}
      <div className="space-y-3 pt-2 border-t">
        <h2 className="text-sm font-semibold flex items-center gap-1.5">
          <Upload className="h-4 w-4" /> Visuels du projet
        </h2>
        <CloudinaryUploader
          name="coverImage"
          label="Image de couverture"
          multiple={false}
          folder="projects/covers"
          defaultValue={coverDefault}
          description="Format paysage recommandé (1200×630). Sera affichée en haut de la page projet."
        />
        <CloudinaryUploader
          name="secondaryImages"
          label="Galerie d'images supplémentaires"
          multiple={true}
          maxFiles={10}
          folder="projects/gallery"
          defaultValue={galleryDefault}
          description="Ces images apparaîtront à la fin de la page projet."
        />
      </div>
    </>
  );
}

function LinkField({
  id,
  label,
  placeholder,
  defaultValue,
}: {
  id: string;
  label: string;
  placeholder: string;
  defaultValue: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </Label>
      <Input id={id} name={id} type="url" defaultValue={defaultValue} placeholder={placeholder} />
    </div>
  );
}