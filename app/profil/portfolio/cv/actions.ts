"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { PORTFOLIO_ROLES } from "@/lib/portfolio";
import { isAiEnabled, checkAiRateLimit } from "@/lib/ai/guard";
import {
  improveBullet as aiImproveBullet,
  generateSummary as aiGenerateSummary,
  suggestSkills as aiSuggestSkills,
  translateToEnglish as aiTranslateText, // ← renommé (fix récursion)
} from "@/lib/ai/cv";

async function requirePortfolioUser() {
  const session = await auth();
  const user = session?.user as any;
  if (!user || !PORTFOLIO_ROLES.includes(user.role)) {
    throw new Error("Accès refusé.");
  }
  return user;
}

// ─── Save CV ─────────────────────────────────────
const cvSchema = z.object({
  template: z.enum(["modern", "minimal"]),
  visibility: z.enum(["public", "private"]),
  data: z.string().min(2, "Données du CV manquantes."),
});

export async function saveCvData(formData: FormData) {
  const user = await requirePortfolioUser();
  const portfolio = await prisma.portfolio.findUnique({
    where: { userId: user.id },
    select: { id: true, slug: true },
  });
  if (!portfolio) throw new Error("Portfolio introuvable. Créez-le d'abord.");

  const parsed = cvSchema.parse({
    template: formData.get("template"),
    visibility: formData.get("visibility"),
    data: formData.get("data"),
  });

  let dataJson: unknown;
  try {
    dataJson = JSON.parse(parsed.data);
  } catch {
    throw new Error("Données du CV invalides (JSON mal formé).");
  }

  if (
    typeof dataJson !== "object" ||
    dataJson === null ||
    Array.isArray(dataJson)
  ) {
    throw new Error("Données du CV invalides (objet attendu).");
  }

  await prisma.portfolio.update({
    where: { id: portfolio.id },
    data: {
      cvTemplate: parsed.template,
      cvVisibility: parsed.visibility,
      cvData: dataJson as any,
      cvUpdatedAt: new Date(),
    },
  });

  revalidatePath(`/portfolio/${portfolio.slug}`);
  revalidatePath(`/portfolio/${portfolio.slug}/cv`);
  revalidatePath("/profil/portfolio/cv/edit");
  redirect(`/portfolio/${portfolio.slug}/cv`);
}

// ─── Upload PDF alternatif ───────────────────────
export async function setCvPdf(formData: FormData) {
  const user = await requirePortfolioUser();
  const portfolio = await prisma.portfolio.findUnique({
    where: { userId: user.id },
    select: { id: true, slug: true },
  });
  if (!portfolio) throw new Error("Portfolio introuvable.");

  const raw = formData.get("cvPdf") as string | null;
  let url: string | null = null;
  let publicId: string | null = null;

  if (raw) {
    const trimmed = raw.trim();
    if (trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === "object") {
          if (typeof parsed.url === "string" && parsed.url.startsWith("http")) {
            url = parsed.url;
          }
          if (typeof parsed.publicId === "string" && parsed.publicId.length > 0) {
            publicId = parsed.publicId;
          }
        }
      } catch {
        /* ignore */
      }
    } else if (trimmed.startsWith("http")) {
      url = trimmed;
    }
  }

  await prisma.portfolio.update({
    where: { id: portfolio.id },
    data: { cvUrl: url, cvPublicId: publicId },
  });

  revalidatePath(`/portfolio/${portfolio.slug}/cv`);
  revalidatePath("/profil/portfolio/cv/edit");
}

// ─── IA ──────────────────────────────────────────
async function requireAi(): Promise<{
  user: any | null;
  error: string | null;
}> {
  const user = await requirePortfolioUser();
  if (!isAiEnabled()) {
    return { user: null, error: "L'assistance IA n'est pas activée." };
  }
  if (!checkAiRateLimit(user.id, 30)) {
    return { user: null, error: "Limite quotidienne atteinte (30 requêtes)." };
  }
  return { user, error: null };
}

export async function aiImprove(
  text: string,
  context?: string
): Promise<{ ok: boolean; result?: string; error?: string }> {
  const { error } = await requireAi();
  if (error) return { ok: false, error };
  if (!text.trim()) return { ok: false, error: "Texte vide." };
  try {
    const result = await aiImproveBullet(text, context);
    return { ok: true, result };
  } catch (err) {
    console.error("[ai improve]", err);
    return { ok: false, error: "Erreur IA. Réessayez." };
  }
}

export async function aiSummary(input: {
  fullName: string;
  headline?: string;
  skills: string[];
  experienceSample?: string;
}): Promise<{ ok: boolean; result?: string; error?: string }> {
  const { error } = await requireAi();
  if (error) return { ok: false, error };
  try {
    const result = await aiGenerateSummary(input);
    return { ok: true, result };
  } catch (err) {
    console.error("[ai summary]", err);
    return { ok: false, error: "Erreur IA. Réessayez." };
  }
}

export async function aiSkills(
  description: string
): Promise<{ ok: boolean; result?: string; error?: string }> {
  const { error } = await requireAi();
  if (error) return { ok: false, error };
  if (!description.trim()) return { ok: false, error: "Description vide." };
  try {
    const result = await aiSuggestSkills(description);
    return { ok: true, result };
  } catch (err) {
    console.error("[ai skills]", err);
    return { ok: false, error: "Erreur IA. Réessayez." };
  }
}

export async function aiTranslate(
  text: string
): Promise<{ ok: boolean; result?: string; error?: string }> {
  const { error } = await requireAi();
  if (error) return { ok: false, error };
  if (!text.trim()) return { ok: false, error: "Texte vide." };
  try {
    // ✅ Appelle bien l'import renommé, PAS la fonction locale
    const result = await aiTranslateText(text);
    return { ok: true, result };
  } catch (err) {
    console.error("[ai translate]", err);
    return { ok: false, error: "Erreur IA. Réessayez." };
  }
}