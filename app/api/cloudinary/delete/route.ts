import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { destroyCloudinaryAsset } from "@/lib/cloudinary";

const ALLOWED_ROLES = ["STUDENT", "ADMIN", "SUPER_ADMIN"];

export async function POST(req: Request) {
  const session = await auth();
  const role = (session?.user as any)?.role;
  if (!session || !ALLOWED_ROLES.includes(role)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const publicId = String(body?.publicId ?? "");
  if (!publicId) {
    return NextResponse.json({ error: "publicId requis" }, { status: 400 });
  }

  await destroyCloudinaryAsset(publicId);
  return NextResponse.json({ ok: true });
}