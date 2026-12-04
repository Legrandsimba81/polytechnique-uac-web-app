export type FaqItem = {
  id: string;
  question: string;
  answer: string;
  href?: string;
  keywords: string[];
  pageHint?: string; // ex. "/innovation" pour suggestions contextuelles
  requiresAuth?: boolean;
};

export const SITE_FAQ: FaqItem[] = [
  {
    id: "publish-project",
    question: "Comment publier un projet ?",
    answer:
      "Rendez-vous sur la page Innovation, puis cliquez sur « Publier un projet ». La publication est réservée aux étudiants et aux administrateurs connectés.",
    href: "/profil/projets/new",
    keywords: ["publier", "projet", "innovation", "étudiant", "créer"],
    pageHint: "/innovation",
    requiresAuth: true,
  },
  {
    id: "see-projects",
    question: "Où voir les projets des étudiants ?",
    answer:
      "Tous les projets publiés sont sur la page Innovation, filtrables par département et par type.",
    href: "/innovation",
    keywords: ["voir", "projets", "innovation", "étudiants", "catalogue"],
  },
  {
    id: "create-portfolio",
    question: "Comment créer mon portfolio ?",
    answer:
      "Accédez à votre espace portfolio depuis votre profil. Vous pourrez y présenter vos compétences, vos réalisations et même générer un CV.",
    href: "/profil/portfolio/edit",
    keywords: ["portfolio", "créer", "cv", "profil", "étudiant", "réalisations"],
    requiresAuth: true,
  },
  {
    id: "portfolios-list",
    question: "Où voir les portfolios des étudiants ?",
    answer:
      "Tous les portfolios publics sont classés par note de la communauté sur la page Portfolios.",
    href: "/portfolios",
    keywords: ["portfolios", "étudiants", "classement", "notes", "voir"],
  },
  {
    id: "check-contributions",
    question: "Comment vérifier mes contributions / dettes ?",
    answer:
      "Les contributions sont accessibles aux étudiants connectés via la page Finance. Vous pouvez y rechercher votre nom pour voir votre statut par mois.",
    href: "/finance",
    keywords: ["contribution", "dette", "finance", "payer", "mois", "statut"],
    requiresAuth: true,
  },
  {
    id: "contact-committee",
    question: "Comment contacter le comité ?",
    answer:
      "Utilisez la page Contact pour envoyer un message direct au comité.",
    href: "/contact",
    keywords: ["contact", "comité", "message", "écrire", "trésorier"],
  },
  {
    id: "committee-members",
    question: "Qui sont les membres du comité ?",
    answer:
      "Retrouvez le délégué, les ministres et tous les membres du comité sur la page Comité.",
    href: "/comite",
    keywords: ["comité", "membres", "délégué", "ministre", "équipe"],
  },
  {
    id: "read-articles",
    question: "Où lire les articles du blog ?",
    answer:
      "Le blog éditorial est accessible sur la page Articles, avec les publications classées par catégorie.",
    href: "/articles",
    keywords: ["articles", "blog", "lire", "actualités"],
  },
  {
    id: "archives",
    question: "Où trouver les archives ?",
    answer:
      "Les projets archivés et articles plus anciens sont disponibles dans la section Archives.",
    href: "/archives?section=projets",
    keywords: ["archives", "ancien", "historique", "passé"],
  },
  {
    id: "download-cv",
    question: "Comment télécharger un CV étudiant ?",
    answer:
      "Chaque portfolio peut avoir un CV. Ouvrez le portfolio de l'étudiant puis cliquez sur « CV » pour l'imprimer ou le télécharger en PDF.",
    keywords: ["cv", "télécharger", "portfolio", "pdf", "imprimer"],
  },
  {
    id: "share-portfolio",
    question: "Comment partager un portfolio ?",
    answer:
      "Chaque portfolio a un bouton « Partager » qui permet de copier le lien, ou de l'envoyer via WhatsApp ou Facebook.",
    keywords: ["partager", "portfolio", "lien", "whatsapp", "facebook"],
  },
  {
    id: "rate-portfolio",
    question: "Comment noter un portfolio ?",
    answer:
      "Ouvrez un portfolio et cliquez sur les étoiles (1 à 5). Un compte connecté est nécessaire, et vous ne pouvez pas noter votre propre portfolio.",
    keywords: ["noter", "étoiles", "rating", "portfolio", "classement"],
    requiresAuth: true,
  },
];

export const CONTEXT_SUGGESTIONS: Record<string, string[]> = {
  "/innovation": ["publish-project", "see-projects", "archives"],
  "/portfolios": ["create-portfolio", "rate-portfolio", "share-portfolio"],
  "/articles": ["read-articles", "archives"],
  "/comite": ["committee-members", "contact-committee"],
  "/contact": ["contact-committee", "committee-members"],
  "/finance": ["check-contributions"],
};