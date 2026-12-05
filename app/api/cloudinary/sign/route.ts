// app/api/cloudinary/sign/route.ts
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { generateSignature } from "@/lib/cloudinary";
import { CLOUDINARY_ROOT_FOLDER } from "@/lib/cloudinary-constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  folder: z
    .string()
    .min(1)
    .max(150)
    .regex(
      /^[a-zA-Z0-9/_-]+$/,
      "Format de dossier invalide (lettres, chiffres, '/', '_', '-' uniquement)."
    ),
});

export async function POST(req: NextRequest) {
  // 🔐 Authentification obligatoire
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  // 🔍 Validation du body
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Paramètre 'folder' invalide." },
      { status: 400 }
    );
  }

  const folder = parsed.data.folder;

  // 🔒 Le dossier doit obligatoirement être sous le root Cloudinary
  if (!folder.startsWith(`${CLOUDINARY_ROOT_FOLDER}/`)) {
    return NextResponse.json(
      {
        error: `Le dossier doit commencer par "${CLOUDINARY_ROOT_FOLDER}/".`,
      },
      { status: 400 }
    );
  }

  // ⚙️ Vérification de la configuration
  if (
    !process.env.CLOUDINARY_CLOUD_NAME ||
    !process.env.CLOUDINARY_API_KEY ||
    !process.env.CLOUDINARY_API_SECRET
  ) {
    console.error("[cloudinary/sign] Variables d'env manquantes.");
    return NextResponse.json(
      { error: "Configuration Cloudinary incomplète." },
      { status: 500 }
    );
  }

  try {
    const sig = generateSignature(folder);
    return NextResponse.json(sig);
  } catch (err) {
    console.error("[cloudinary/sign]", err);
    return NextResponse.json(
      { error: "Erreur de signature." },
      { status: 500 }
    );
  }
}