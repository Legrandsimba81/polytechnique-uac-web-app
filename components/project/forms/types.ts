import type { CollaboratorItem } from "./shared/collaborators-picker";

export type Department =
  | "GENIE_INFORMATIQUE"
  | "ARCHITECTURE"
  | "GENIE_CIVIL"
  | "GENIE_ELECTRIQUE";

export const DEPARTMENTS: readonly Department[] = [
  "GENIE_INFORMATIQUE",
  "ARCHITECTURE",
  "GENIE_CIVIL",
  "GENIE_ELECTRIQUE",
];

export const DEPARTMENT_META: Record<
  Department,
  { label: string; description: string; emoji: string }
> = {
  GENIE_INFORMATIQUE: {
    label: "Génie Informatique",
    description: "Web, mobile, IA, systèmes et réseaux",
    emoji: "💻",
  },
  ARCHITECTURE: {
    label: "Architecture",
    description: "Urbanisme, habitat durable, maquettes 3D",
    emoji: "🏛️",
  },
  GENIE_CIVIL: {
    label: "Génie Civil",
    description: "Structures, hydraulique, voirie, géotechnique",
    emoji: "🏗️",
  },
  GENIE_ELECTRIQUE: {
    label: "Génie Électrique",
    description: "Énergie, automatisme, électronique, réseaux",
    emoji: "⚡",
  },
};

export const DEFAULT_PROJECT_TYPES: Record<Department, readonly string[]> = {
  GENIE_INFORMATIQUE: ["Application Web", "Application Mobile", "IA / Data", "Système / Réseau"],
  ARCHITECTURE: ["Urbanisme", "Habitat durable", "Design intérieur", "Maquette / 3D"],
  GENIE_CIVIL: ["Structure", "Hydraulique", "Voirie / Transport", "Géotechnique"],
  GENIE_ELECTRIQUE: ["Énergie solaire", "Automatisme", "Électronique", "Réseaux électriques"],
};

export type InitialProject = {
  id: string;
  title: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  department: Department;
  projectType: string;
  tags: string[];
  metadata: Record<string, any> | null;
  links: {
    github?: string | null;
    website?: string | null;
    demo?: string | null;
    video?: string | null;
  } | null;
  images: { id: string; url: string; caption: string | null }[];
  // phase 3 / 4
  model3dUrl?: string | null;

  // ── 3D ──
  model3dPublicId?: string | null;
  model3dFormat?: string | null;
  // ── Collaborateurs ──
  collaborators?: CollaboratorItem[];
};