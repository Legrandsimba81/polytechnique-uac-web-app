import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { generateSignature } from "@/lib/cloudinary";

const ALLOWED_ROLES = ["STUDENT", "ADMIN", "SUPER_ADMIN"];

export async function POST(req: Request) {
  const session = await auth();
  const role = (session?.user as any)?.role;
  if (!session || !ALLOWED_ROLES.includes(role)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const folder = String(body?.folder ?? "projects").replace(/[^a-z0-9/_-]/gi, "");

  const sig = generateSignature(`polytechnique/${folder || "projects"}`);
  return NextResponse.json(sig);
}