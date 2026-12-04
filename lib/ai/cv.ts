import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import { getGeminiModel } from "./guard";

const model = () => google(getGeminiModel());

function clean(raw: string): string {
  return raw.trim().replace(/^["'«»]+|["'«»]+$/g, "").trim();
}

export async function improveBullet(text: string, context?: string): Promise<string> {
  const { text: out } = await generateText({
    model: model(),
    system:
      "Tu es un rédacteur de CV professionnel francophone. Reformule le point clé fourni en UNE phrase courte et impactante, à la forme verbale (commence par un verbe d'action). Ne mets pas de guillemets. Maximum 200 caractères.",
    prompt: `${context ? `Contexte du poste: ${context}\n\n` : ""}Point à améliorer: "${text}"`,
    temperature: 0.4,
  });
  return clean(out);
}

export async function generateSummary(input: {
  fullName: string;
  headline?: string;
  skills: string[];
  experienceSample?: string;
}): Promise<string> {
  const { text: out } = await generateText({
    model: model(),
    system:
      "Tu rédiges le résumé de profil d'un CV étudiant. En 3 phrases maximum, en français, impersonnel ou 'Étudiant en...'. Mets en avant la formation, les compétences principales et un objectif professionnel. Pas de clichés vides.",
    prompt: `Nom: ${input.fullName}
Accroche: ${input.headline ?? "—"}
Compétences: ${input.skills.join(", ") || "—"}
Expérience échantillon: ${input.experienceSample ?? "—"}`,
    temperature: 0.5,
  });
  return clean(out);
}

export async function suggestSkills(description: string): Promise<string> {
  const { text: out } = await generateText({
    model: model(),
    system:
      "Tu extrais 5 compétences techniques pertinentes à partir d'une description de projet/expérience. Réponds UNIQUEMENT par une liste séparée par des virgules, sans phrase, sans numérotation, en français.",
    prompt: `Description: ${description}`,
    temperature: 0.3,
  });
  return clean(out);
}

export async function translateToEnglish(text: string): Promise<string> {
  const { text: out } = await generateText({
    model: model(),
    system:
      "Traduis en anglais professionnel de CV. Conserve la concision et l'impact. Pas de guillemets, pas d'explication.",
    prompt: text,
    temperature: 0.2,
  });
  return clean(out);
}