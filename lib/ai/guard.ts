// Rate limiting IA (in-memory, ok pour MVP — reset au redémarrage serveur)
const buckets = new Map<string, { count: number; resetAt: number }>();

export function isAiEnabled(): boolean {
  return (
    process.env.AI_ENABLED === "true" &&
    !!process.env.GOOGLE_GENERATIVE_AI_API_KEY
  );
}

export function checkAiRateLimit(key: string, dailyLimit = 30): boolean {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || entry.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + 24 * 60 * 60 * 1000 });
    return true;
  }
  if (entry.count >= dailyLimit) return false;
  entry.count++;
  return true;
}

/**
 * Modèle Gemini configurable. Défaut : gemini-1.5-flash (universellement dispo).
 * Override : GEMINI_MODEL=gemini-2.0-flash dans .env.local
 */
export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
}