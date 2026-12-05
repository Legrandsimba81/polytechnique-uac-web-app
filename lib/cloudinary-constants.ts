// lib/cloudinary-constants.ts

/**
 * Dossier racine Cloudinary. Tous les uploads doivent être placés
 * sous ce préfixe. Doit être identique côté serveur (signature) et
 * côté client (upload), sinon Cloudinary renvoie "Invalid Signature".
 */
export const CLOUDINARY_ROOT_FOLDER = "polytechnique";