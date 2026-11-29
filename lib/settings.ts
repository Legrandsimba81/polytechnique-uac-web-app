import { cache } from "react";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

/**
 * Retourne (et crée au besoin) le singleton des paramètres du site.
 *
 * - `upsert` atomique (INSERT … ON CONFLICT DO UPDATE sur Postgres)
 *   → évite la race `findUnique + create` au build.
 * - `catch P2002` → filet de sécurité si Prisma retombe sur find+create
 *   ou si deux workers insèrent en parallèle.
 * - `cache()` React → dédoublonne les appels dans un même rendu
 *   (generateMetadata + composant page appellent tous deux getSettings()).
 */
export const getSettings = cache(async () => {
  try {
    return await prisma.siteSettings.upsert({
      where: { id: "singleton" },
      update: {},
      create: { id: "singleton" },
    });
  } catch (err) {
    if ((err as Prisma.PrismaClientKnownRequestError)?.code === "P2002") {
      const existing = await prisma.siteSettings.findUnique({
        where: { id: "singleton" },
      });
      if (existing) return existing;
    }
    throw err;
  }
});

export const DEFAULT_SITE_PAGES = [
  {
    key: "faculty-presentation",
    title: "Présentation de la faculté",
    content:
      "<h1>La Faculté de Polytechnique</h1><p>Présentation de la faculté, de ses départements et de ses missions.</p>",
  },
  {
    key: "committee-about",
    title: "À propos du comité",
    content:
      "<h1>Le Comité des Étudiants</h1><p>Mission, valeurs et organisation du comité étudiant.</p>",
  },
  {
    key: "legal-notice",
    title: "Mentions légales",
    content:
      "<h1>Mentions légales</h1><p>Informations légales du site du Comité des Étudiants.</p>",
  },
  {
    key: "privacy-policy",
    title: "Politique de confidentialité",
    content:
      "<h1>Politique de confidentialité</h1><p>Comment nous collectons et protégeons vos données.</p>",
  },
];

/**
 * Insère les pages par défaut manquantes.
 *
 * ⚠️ `upsert` au lieu de `findUnique + create` : au build, plusieurs pages
 * prérendues peuvent appeler cette fonction en parallèle → le pattern
 * `findUnique + create` provoque des `P2002` sur `key`.
 * `upsert` avec `update: {}` = "insère si absent, ne touche à rien sinon".
 */
export async function ensureSitePagesSeeded() {
  await Promise.all(
    DEFAULT_SITE_PAGES.map((page) =>
      prisma.sitePage.upsert({
        where: { key: page.key },
        update: {}, // ne pas écraser une page éditée par l'admin
        create: page,
      })
    )
  );
}