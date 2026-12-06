// Compression client-side best-effort via gltf-transform.
// Retourne un Blob GLB compressé (ou l'original si la compression échoue).

export type CompressionResult = {
  blob: Blob;
  savedBytes: number;
  success: boolean;
};

async function resizeImageBytesToWebp(
  bytes: Uint8Array,
  maxSize = 1024,
  quality = 0.8
): Promise<{ bytes: Uint8Array; mimeType: string } | null> {
  if (typeof document === "undefined") return null;

  const safeInput = new Uint8Array(bytes);
  const blob = new Blob([safeInput]);
  const bitmap = await createImageBitmap(blob);

  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const targetW = Math.max(1, Math.round(bitmap.width * scale));
  const targetH = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return null;
  }

  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  bitmap.close();

  const webpBlob: Blob | null = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/webp", quality)
  );

  if (!webpBlob) return null;

  const buffer = await webpBlob.arrayBuffer();
  return {
    bytes: new Uint8Array(buffer),
    mimeType: "image/webp",
  };
}

export async function compressGlb(file: File): Promise<CompressionResult> {
  const fallback: CompressionResult = {
    blob: file,
    savedBytes: 0,
    success: false,
  };

  try {
    const { WebIO } = await import("@gltf-transform/core");
    const { dedup, prune, resample } = await import("@gltf-transform/functions");

    const io = new WebIO();
    const arrayBuffer = await file.arrayBuffer();
    const doc = await io.readBinary(new Uint8Array(arrayBuffer));

    await doc.transform(dedup(), prune(), resample());

    // Compresser et limiter les textures à 1024px max en WebP
    for (const texture of doc.getRoot().listTextures()) {
      const img = texture.getImage();
      if (!img) continue;

      const resized = await resizeImageBytesToWebp(img, 1024, 0.8);
      if (resized && resized.bytes.byteLength < img.byteLength) {
        texture.setImage(resized.bytes);
        texture.setMimeType(resized.mimeType);
      }
    }

    await doc.transform(dedup(), prune());

    const out = await io.writeBinary(doc);
    const safeOut = new Uint8Array(out);
    const blob = new Blob([safeOut], { type: "model/gltf-binary" });

    // Ne garder la version compressée que si elle est réellement plus légère
    if (blob.size >= file.size) {
      return fallback;
    }

    return {
      blob,
      savedBytes: file.size - blob.size,
      success: true,
    };
  } catch (err) {
    console.warn("[model3d] compression failed, using original:", err);
    return fallback;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}