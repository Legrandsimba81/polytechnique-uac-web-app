import { prisma } from "@/lib/prisma";

export async function getSettings() {
  let settings = await prisma.siteSettings.findUnique({
    where: { id: "singleton" },
  });
  if (!settings) {
    settings = await prisma.siteSettings.create({ data: { id: "singleton" } });
  }
  return settings;
}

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

export async function ensureSitePagesSeeded() {
  for (const page of DEFAULT_SITE_PAGES) {
    const exists = await prisma.sitePage.findUnique({
      where: { key: page.key },
    });
    if (!exists) {
      await prisma.sitePage.create({ data: page });
    }
  }
}