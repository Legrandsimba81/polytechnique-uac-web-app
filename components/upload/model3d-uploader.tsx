"use client";

import { useRef, useState } from "react";
import { Box, Loader2, Trash2, Upload, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MODEL_3D_MAX_SIZE_MB } from "@/lib/innovations";
import { compressGlb, formatBytes } from "@/lib/model3d/compress";

type CurrentModel = { url: string; publicId: string; format: "glb" | "gltf" };

export function Model3DUploader({
  name,
  defaultValue,
}: {
  name: string;
  defaultValue?: CurrentModel;
}) {
  const [current, setCurrent] = useState<CurrentModel | null>(defaultValue ?? null);
  const [uploading, setUploading] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [compressionInfo, setCompressionInfo] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setError(null);
    setCompressionInfo(null);

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "glb" && ext !== "gltf") {
      setError("Format non supporté. Utilisez un fichier .glb ou .gltf.");
      return;
    }

    if (file.size > MODEL_3D_MAX_SIZE_MB * 1024 * 1024) {
      setError(`Fichier trop volumineux (max ${MODEL_3D_MAX_SIZE_MB} MB).`);
      return;
    }

    let blobToUpload: Blob = file;
    const originalSize = file.size;
    const originalExt = ext;

    // Compression si > 5MB
    if (file.size > 5 * 1024 * 1024 && ext === "glb") {
      setCompressing(true);
      try {
        const { blob, savedBytes, success } = await compressGlb(file);
        if (success) {
          blobToUpload = blob;
          setCompressionInfo(
            `Compressé : ${formatBytes(originalSize)} → ${formatBytes(blob.size)} (−${formatBytes(savedBytes)})`
          );
        }
      } finally {
        setCompressing(false);
      }
    }

    setUploading(true);
    try {
      // 1. Signature
      const signRes = await fetch("/api/cloudinary/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "projects/models" }),
      });
      const signData = await signRes.json().catch(() => ({}));

      if (!signRes.ok) {
        throw new Error(
          signData?.error ??
            `Signature indisponible (${signRes.status}).`
        );
      }

      const { signature, timestamp, cloudName, apiKey } = signData;

      if (!cloudName || !apiKey || !signature) {
        console.error("[model3d] sign response incomplete:", signData);
        throw new Error("Signature Cloudinary incomplète.");
      }

      // 2. Upload raw
      const fd = new FormData();
      // ⚠️ On conserve le nom et l'extension originale
      fd.append("file", blobToUpload, file.name);
      fd.append("api_key", apiKey);
      fd.append("timestamp", String(timestamp));
      fd.append("signature", signature);
      fd.append("folder", "projects/models");

      const upRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`,
        { method: "POST", body: fd }
      );

      // ⚠️ EXPOSE la vraie erreur Cloudinary
      if (!upRes.ok) {
        const errorData = await upRes.json().catch(() => null);
        console.error("[model3d] cloudinary raw upload failed:", {
          status: upRes.status,
          data: errorData,
        });
        const cloudMsg = errorData?.error?.message ?? "";
        throw new Error(
          cloudMsg
            ? `Cloudinary : ${cloudMsg}`
            : `Échec upload Cloudinary (${upRes.status}).`
        );
      }

      const data = await upRes.json();

      setCurrent({
        url: data.secure_url,
        publicId: data.public_id,
        format: originalExt as "glb" | "gltf",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur d'upload.");
    } finally {
      setUploading(false);
    }
  }

  function clear() {
    setCurrent(null);
    setCompressionInfo(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="space-y-2">
      <input
        type="hidden"
        name={name}
        value={current ? JSON.stringify(current) : ""}
      />

      {current ? (
        <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
          <Box className="h-8 w-8 text-primary shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">
              Maquette 3D chargée ({current.format.toUpperCase()})
            </p>
            <a
              href={current.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-muted-foreground hover:underline truncate block"
            >
              {current.url}
            </a>
          </div>
          <Button type="button" size="sm" variant="ghost" onClick={clear}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ) : (
        <div
          className="rounded-lg border-2 border-dashed p-8 text-center cursor-pointer hover:bg-accent transition"
          onClick={() => !uploading && !compressing && inputRef.current?.click()}
        >
          {uploading ? (
            <>
              <Loader2 className="h-8 w-8 mx-auto mb-2 animate-spin text-muted-foreground" />
              <p className="text-sm">Upload en cours…</p>
            </>
          ) : compressing ? (
            <>
              <Loader2 className="h-8 w-8 mx-auto mb-2 animate-spin text-muted-foreground" />
              <p className="text-sm">Compression en cours…</p>
            </>
          ) : (
            <>
              <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm font-medium">Charger une maquette 3D</p>
              <p className="text-xs text-muted-foreground mt-1">
                Format .glb / .gltf — max {MODEL_3D_MAX_SIZE_MB} MB — compression auto si &gt; 5 MB
              </p>
            </>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".glb,.gltf,model/gltf-binary,model/gltf+json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />

      {compressionInfo && (
        <p className="text-xs text-emerald-600 dark:text-emerald-400">
          ✓ {compressionInfo}
        </p>
      )}
      {error && (
        <p className="flex items-start gap-1 text-xs text-destructive break-words">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}