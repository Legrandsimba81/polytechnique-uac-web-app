// lib/cloudinary.ts
import { v2 as cloudinary } from "cloudinary";
import { CLOUDINARY_ROOT_FOLDER } from "./cloudinary-constants";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export type CloudinarySignature = {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
};

/**
 * Génère la signature d'upload Cloudinary pour un dossier donné.
 * ⚠️ Le `folder` reçu ici est EXACTEMENT celui que le client devra envoyer
 * à api.cloudinary.com — pas de transformation, pas de préfixe ajouté.
 */
export function generateSignature(folder: string): CloudinarySignature {
  if (!folder.startsWith(`${CLOUDINARY_ROOT_FOLDER}/`)) {
    throw new Error(
      `Le dossier doit commencer par "${CLOUDINARY_ROOT_FOLDER}/". Reçu : "${folder}".`
    );
  }

  const timestamp = Math.round(Date.now() / 1000);
  const params = { timestamp, folder };

  const signature = cloudinary.utils.api_sign_request(
    params,
    process.env.CLOUDINARY_API_SECRET!
  );

  return {
    signature,
    timestamp,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
    apiKey: process.env.CLOUDINARY_API_KEY!,
    folder, // on renvoie la valeur signée pour que le client l'utilise telle quelle
  };
}

export async function destroyCloudinaryAsset(publicId: string) {
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error("[cloudinary] destroy failed:", err);
  }
}

export async function destroyCloudinaryRawAsset(publicId: string) {
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "raw" });
  } catch (err) {
    console.error("[cloudinary] destroy raw failed:", err);
  }
}

export function extractPublicId(url: string): string | null {
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-z0-9]+)?$/i);
  return match?.[1] ?? null;
}