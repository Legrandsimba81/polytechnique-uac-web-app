// components/upload/cloudinary-uploader.tsx
"use client";

import { useCallback, useState } from "react";
import {
  Upload,
  X,
  Loader2,
  ImageIcon,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CLOUDINARY_ROOT_FOLDER } from "@/lib/cloudinary-constants";

export type UploadedImage = { url: string; publicId: string };

type Props = {
  name: string;
  label: string;
  multiple?: boolean;
  /**
   * Sous-dossier relatif au root Cloudinary.
   * Ex : "committee/members/abc123" → uploadé dans "polytechnique/committee/members/abc123".
   * Si vous passez déjà un chemin commençant par "polytechnique/", il est conservé tel quel.
   */
  folder?: string;
  maxFiles?: number;
  defaultValue?: UploadedImage[];
  description?: string;
  /** Permet de choisir une image existante via un lien Cloudinary (URL directe) */
  allowUrlInput?: boolean;
};

/** Calcule le dossier final Cloudinary, en garantissant un seul préfixe root. */
function resolveFolder(sub: string | undefined): string {
  const base = sub?.trim() || "projects";
  return base.startsWith(`${CLOUDINARY_ROOT_FOLDER}/`)
    ? base
    : `${CLOUDINARY_ROOT_FOLDER}/${base}`;
}

export function CloudinaryUploader({
  name,
  label,
  multiple = false,
  folder = "projects",
  maxFiles = 10,
  defaultValue = [],
  description,
  allowUrlInput = true,
}: Props) {
  const [images, setImages] = useState<UploadedImage[]>(defaultValue);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [urlInput, setUrlInput] = useState("");

  const uploadFile = async (file: File): Promise<UploadedImage> => {
    // ✅ Une SEULE source de vérité pour le folder, réutilisée partout
    const finalFolder = resolveFolder(folder);

    // 1) Signature sur le dossier FINAL
    const signRes = await fetch("/api/cloudinary/sign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folder: finalFolder }),
    });
    if (!signRes.ok) {
      const j = await signRes.json().catch(() => ({}));
      throw new Error(j.error ?? "Signature Cloudinary refusée.");
    }
    const { signature, timestamp, cloudName, apiKey } = await signRes.json();

    // 2) Upload avec EXACTEMENT le même folder que celui signé
    const fd = new FormData();
    fd.append("file", file);
    fd.append("api_key", apiKey);
    fd.append("timestamp", String(timestamp));
    fd.append("signature", signature);
    fd.append("folder", finalFolder); // ✅ identique à la signature

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      { method: "POST", body: fd }
    );

    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      throw new Error(j.error?.message ?? "Échec de l'upload.");
    }
    const json = await res.json();
    return { url: json.secure_url, publicId: json.public_id };
  };

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const arr = Array.from(files);
      if (arr.length === 0) return;

      if (!multiple && images.length + arr.length > 1) {
        setError("Une seule image autorisée ici.");
        return;
      }
      if (images.length + arr.length > maxFiles) {
        setError(`Maximum ${maxFiles} images.`);
        return;
      }

      setError(null);
      setUploading(true);
      setProgress(0);

      try {
        for (let i = 0; i < arr.length; i++) {
          const file = arr[i];
          if (!file.type.startsWith("image/")) {
            throw new Error(`${file.name} n'est pas une image.`);
          }
          if (file.size > 5 * 1024 * 1024) {
            throw new Error(`${file.name} dépasse 5 Mo.`);
          }
          const uploaded = await uploadFile(file);
          setImages((prev) => [...prev, uploaded]);
          setProgress(Math.round(((i + 1) / arr.length) * 100));
        }
      } catch (err: any) {
        setError(err?.message ?? "Erreur lors de l'upload.");
      } finally {
        setUploading(false);
        setProgress(0);
      }
    },
    [images, maxFiles, multiple, folder]
  );

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
  };

  const removeImage = async (index: number) => {
    const target = images[index];
    setImages((prev) => prev.filter((_, i) => i !== index));
    // Suppression best-effort côté Cloudinary (uniquement si on a un publicId)
    if (target?.publicId) {
      fetch("/api/cloudinary/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicId: target.publicId }),
      }).catch(() => {});
    }
  };

  const addFromUrl = () => {
    const url = urlInput.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) {
      setError("L'URL doit commencer par http:// ou https://");
      return;
    }
    if (!multiple && images.length > 0) {
      setError("Une seule image autorisée.");
      return;
    }
    if (images.length >= maxFiles) {
      setError(`Maximum ${maxFiles} images.`);
      return;
    }
    setImages((prev) => [...prev, { url, publicId: "" }]);
    setUrlInput("");
    setError(null);
  };

  const serialized = multiple ? JSON.stringify(images) : images[0]?.url ?? "";

  return (
    <div className="space-y-2">
      {/* Header cliquable (dropdown) */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 rounded-lg border bg-muted/30 px-4 py-2.5 hover:bg-muted/50 transition"
      >
        <div className="flex items-center gap-2 text-sm font-medium">
          <ImageIcon className="h-4 w-4 text-primary" />
          {label}
          {images.length > 0 && (
            <span className="ml-1 rounded-full bg-primary text-primary-foreground text-xs px-2 py-0.5">
              {images.length}
            </span>
          )}
        </div>
        {isOpen ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground" />
        )}
      </button>

      {/* Input caché pour le form */}
      <input type="hidden" name={name} value={serialized} readOnly />

      {/* Contenu du dropdown */}
      {isOpen && (
        <div className="rounded-lg border bg-card p-3 space-y-3">
          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}

          {/* Zone drag & drop */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            className={cn(
              "rounded-lg border-2 border-dashed p-6 text-center transition",
              isDragging
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            )}
          >
            <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm font-medium">
              Glissez des images ici, ou sélectionnez-en
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              JPEG, PNG, WebP, GIF · 5 Mo max
            </p>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple={multiple}
              onChange={(e) => e.target.files && handleFiles(e.target.files)}
              disabled={uploading}
              className="mt-3 block mx-auto text-xs"
            />
          </div>

          {/* URL directe (optionnel) */}
          {allowUrlInput && (
            <div className="flex gap-2">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="…ou collez une URL d'image existante"
                className="flex-1 rounded-md border bg-background px-3 py-1.5 text-xs"
                disabled={uploading}
              />
              <button
                type="button"
                onClick={addFromUrl}
                disabled={uploading || !urlInput}
                className="rounded-md border bg-secondary px-3 py-1.5 text-xs font-medium hover:bg-accent disabled:opacity-50"
              >
                Ajouter
              </button>
            </div>
          )}

          {/* Progression */}
          {uploading && (
            <div className="space-y-1">
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Loader2 className="h-3 w-3 animate-spin" />
                Envoi en cours… {progress}%
              </p>
            </div>
          )}

          {error && <p className="text-xs text-destructive">{error}</p>}

          {/* Aperçus */}
          {images.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {images.map((img, i) => (
                <div key={`${img.publicId || img.url}-${i}`} className="relative group">
                  <img
                    src={img.url}
                    alt=""
                    className="aspect-square w-full rounded-md object-cover border"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute top-1 right-1 rounded-full bg-destructive text-white p-1 opacity-0 group-hover:opacity-100 transition"
                    aria-label="Retirer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}