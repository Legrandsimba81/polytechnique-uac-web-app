import { SITE_FAQ, type FaqItem } from "./faq";

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Score simple : mots en commun pondérés + bonus si inclus dans la question.
 * Tolérant aux fautes légères via inclusion partielle.
 */
function scoreFaq(query: string, item: FaqItem): number {
  const q = normalize(query);
  if (!q) return 0;
  const qWords = q.split(" ").filter((w) => w.length > 2);
  if (qWords.length === 0) return 0;

  const haystack = normalize(
    `${item.question} ${item.answer} ${item.keywords.join(" ")}`
  );

  let score = 0;
  for (const w of qWords) {
    if (haystack.includes(w)) score += 2;
    // tolérance : mot de 5+ lettres dont les 3 premières matchent
    if (w.length >= 5 && haystack.includes(w.slice(0, 3))) score += 1;
  }

  // bonus si la question contient exactement une sous-chaîne de la requête
  if (normalize(item.question).includes(q)) score += 3;

  return score;
}

export function searchFaq(
  query: string,
  limit = 5
): { item: FaqItem; score: number }[] {
  return SITE_FAQ.map((item) => ({ item, score: scoreFaq(query, item) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}