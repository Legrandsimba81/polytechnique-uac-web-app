import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);

const ADMIN_PATH = /^\/admin(\/|$)/;
const PROFILE_PATH = /^\/profil(\/|$)/;
const PROFILE_PROJECTS_PATH = /^\/profil\/projets(\/|$)/;

const ADMIN_ROLES = ["ADMIN", "SUPER_ADMIN", "FINANCE"];
const PROJECT_ROLES = ["STUDENT", "ADMIN", "SUPER_ADMIN"];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const role = (req.auth?.user as any)?.role;

  // ─── ADMIN ────────────────────────────────────────
  if (ADMIN_PATH.test(pathname)) {
    if (!req.auth) {
      const url = new URL("/login", req.url);
      url.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(url);
    }
    if (!ADMIN_ROLES.includes(role)) {
      return NextResponse.redirect(new URL("/", req.url));
    }
    // FINANCE → limité au module finance
    if (role === "FINANCE" && !pathname.startsWith("/admin/finance")) {
      return NextResponse.redirect(new URL("/admin/finance", req.url));
    }
  }

  // ─── PROFIL ───────────────────────────────────────
  if (PROFILE_PATH.test(pathname)) {
    // Non connecté → login avec retour vers la page demandée
    if (!req.auth) {
      const url = new URL("/login", req.url);
      url.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(url);
    }

    // /profil/projets/* exige un rôle autorisé à publier
    if (PROFILE_PROJECTS_PATH.test(pathname)) {
      if (!PROJECT_ROLES.includes(role)) {
        return NextResponse.redirect(new URL("/profil", req.url));
      }
    }
    // /profil (racine) → tout utilisateur connecté
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/admin/:path*", "/profil/:path*"],
};