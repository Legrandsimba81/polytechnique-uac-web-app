// Compression client-side best-effort via gltf-transform.
// Retourne un Blob GLB compressé (ou l'original si la compression échoue).

export type CompressionResult = {
  blob: Blob;
  savedBytes: number;
  success: boolean;
};

export async function compressGlb(file: File): Promise<CompressionResult> {
  const fallback: CompressionResult = { blob: file, savedBytes: 0, success: false };

  try {
    const { WebIO } = await import("@gltf-transform/core");
    const { dedup, prune, resample } = await import("@gltf-transform/functions");

    const io = new WebIO();
    const arrayBuffer = await file.arrayBuffer();
    const doc = await io.readBinary(new Uint8Array(arrayBuffer));

    await doc.transform(dedup(), prune(), resample());

    const out = await io.writeBinary(doc);
    const blob = new Blob([out], { type: "model/gltf-binary" });

    return {
      blob,
      savedBytes: Math.max(0, file.size - blob.size),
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