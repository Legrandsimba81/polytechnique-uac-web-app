import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { generateSignature } from "@/lib/cloudinary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  folder: z.string().min(1).max(100),
});

export async function POST(req: NextRequest) {
  // Authentification obligatoire (évite usage anonyme de ta clé Cloudinary)
  const session = await auth();
  const user = session?.user as any;
  if (!user) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Paramètre 'folder' manquant ou invalide." },
      { status: 400 }
    );
  }

  // Vérifie la config Cloudinary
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
    const sig = generateSignature(parsed.data.folder);
    return NextResponse.json(sig);
  } catch (err) {
    console.error("[cloudinary/sign]", err);
    return NextResponse.json(
      { error: "Erreur de signature." },
      { status: 500 }
    );
  }
}