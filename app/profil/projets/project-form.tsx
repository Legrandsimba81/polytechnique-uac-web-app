"use client";

import { useMemo, useState, useTransition } from "react";
import { AlertCircle, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEPARTMENT_LABEL } from "@/lib/innovations";
import { CloudinaryUploader } from "@/components/upload/cloudinary-uploader";
import { TiptapEditor } from "@/components/editor/tiptap-editor";

type Department =
  | "GENIE_INFORMATIQUE"
  | "ARCHITECTURE"
  | "GENIE_CIVIL"
  | "GENIE_ELECTRIQUE";

const DEPARTMENTS: readonly Department[] = [
  "GENIE_INFORMATIQUE",
  "ARCHITECTURE",
  "GENIE_CIVIL",
  "GENIE_ELECTRIQUE",
];

const DEFAULT_PROJECT_TYPES: Record<Department, readonly string[]> = {
  GENIE_INFORMATIQUE: [
    "Application Web",
    "Application Mobile",
    "IA / Data",
    "Système / Réseau",
  ],
  ARCHITECTURE: [
    "Urbanisme",
    "Habitat durable",
    "Design intérieur",
    "Maquette / 3D",
  ],
  GENIE_CIVIL: ["Structure", "Hydraulique", "Voirie / Transport", "Géotechnique"],
  GENIE_ELECTRIQUE: [
    "Énergie solaire",
    "Automatisme",
    "Électronique",
    "Réseaux électriques",
  ],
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
};

export function ProjectForm({
  action,
  initial,
  isEdit = false,
}: {
  action: (formData: FormData) => void | Promise<void>;
  initial?: InitialProject;
  isEdit?: boolean;
}) {
  const [department, setDepartment] = useState<Department>(
    initial?.department ?? "GENIE_INFORMATIQUE"
  );
  const [projectType, setProjectType] = useState<string>(
    initial?.projectType ??
      DEFAULT_PROJECT_TYPES[initial?.department ?? "GENIE_INFORMATIQUE"][0]
  );
  const [metadataJson, setMetadataJson] = useState<string>(
    initial?.metadata ? JSON.stringify(initial.metadata, null, 2) : ""
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Liste des types disponibles + valeur courante si différente (mode édition)
  const availableTypes = useMemo(() => {
    const list = [...DEFAULT_PROJECT_TYPES[department]];
    if (projectType && !list.includes(projectType)) {
      list.unshift(projectType);
    }
    return list;
  }, [department, projectType]);

  function handleDepartmentChange(nextDept: Department) {
    setDepartment(nextDept);
    if (!isEdit) {
      // En création : on remet toujours le premier type par défaut
      setProjectType(DEFAULT_PROJECT_TYPES[nextDept][0] ?? "");
    } else {
      // En édition : on ne change le type que s'il devient invalide
      const validTypes = DEFAULT_PROJECT_TYPES[nextDept];
      if (!validTypes.includes(projectType)) {
        setProjectType(validTypes[0] ?? "");
      }
    }
  }

  function handleSubmit(formData: FormData) {
    setError(null);

    // Validation du contenu (Tiptap renvoie du HTML, on retire les balises)
    const rawContent = String(formData.get("content") ?? "").trim();
    const stripped = rawContent.replace(/<[^>]*>/g, "").trim();
    if (stripped.length < 10) {
      setError(
        "La description détaillée doit contenir au moins 10 caractères."
      );
      return;
    }

    // Validation du JSON metadata
    if (metadataJson.trim()) {
      try {
        const parsed = JSON.parse(metadataJson);
        if (
          typeof parsed !== "object" ||
          parsed === null ||
          Array.isArray(parsed)
        ) {
          setError(
            'Les métadonnées doivent être un objet JSON valide (ex. {"année": "2026"}).'
          );
          return;
        }
      } catch {
        setError("Le format JSON des métadonnées est invalide.");
        return;
      }
    }

    startTransition(async () => {
      try {
        await action(formData);
      } catch (err) {
        // Next.js `redirect()` lève une erreur spéciale : on la laisse remonter
        if (
          err &&
          typeof err === "object" &&
          "digest" in err &&
          typeof (err as { digest?: unknown }).digest === "string" &&
          (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
        ) {
          throw err;
        }
        setError(
          err instanceof Error
            ? err.message
            : "Une erreur est survenue lors de la publication."
        );
      }
    });
  }

  // Valeurs initiales pour les champs non contrôlés
  const tagsInitial = initial?.tags?.join(", ") ?? "";
  const coverDefault = initial?.coverImage
    ? [{ url: initial.coverImage, publicId: "" }]
    : [];
  const galleryDefault =
    initial?.images?.map((i) => ({ url: i.url, publicId: "" })) ?? [];

  return (
    <form
      action={handleSubmit}
      className="space-y-6 rounded-xl border bg-card p-6"
    >
      {/* hidden id en mode édition */}
      {isEdit && initial && (
        <input type="hidden" name="id" value={initial.id} />
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Titre & Résumé */}
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="title">
            Titre du projet <span className="text-destructive">*</span>
          </Label>
          <Input
            id="title"
            name="title"
            required
            minLength={3}
            defaultValue={initial?.title ?? ""}
            placeholder="Ex. Système intelligent de suivi énergétique"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="excerpt">Résumé court (extrait)</Label>
          <Input
            id="excerpt"
            name="excerpt"
            defaultValue={initial?.excerpt ?? ""}
            placeholder="Une phrase ou deux pour résumer l'objectif du projet..."
          />
        </div>
      </div>

      {/* Département & Type */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="department">
            Département <span className="text-destructive">*</span>
          </Label>
          <select
            id="department"
            name="department"
            value={department}
            onChange={(e) =>
              handleDepartmentChange(e.target.value as Department)
            }
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          >
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {DEPARTMENT_LABEL[dept]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="projectType">
            Type de projet <span className="text-destructive">*</span>
          </Label>
          <select
            id="projectType"
            name="projectType"
            value={projectType}
            onChange={(e) => setProjectType(e.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          >
            {availableTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Description avec TipTap */}
      <div className="space-y-1.5">
        <Label>
          Description détaillée <span className="text-destructive">*</span>
        </Label>
        <p className="text-xs text-muted-foreground">
          Décrivez le contexte, la méthodologie, les outils utilisés et les
          résultats. Utilisez la barre d&apos;outils pour mettre en forme.
        </p>
        <TiptapEditor
          name="content"
          defaultValue={initial?.content ?? ""}
        />
      </div>

      {/* Tags */}
      <div className="space-y-1.5">
        <Label htmlFor="tags">Mots-clés / Tags</Label>
        <Input
          id="tags"
          name="tags"
          defaultValue={tagsInitial}
          placeholder="Ex. iot, react, solaire, capteur (séparés par des virgules)"
        />
      </div>

      {/* Liens externes */}
      <div className="space-y-3 pt-2 border-t">
        <h2 className="text-sm font-semibold">Liens associés (optionnels)</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label
              htmlFor="githubUrl"
              className="text-xs font-medium text-muted-foreground"
            >
              Dépôt GitHub / Code source
            </Label>
            <Input
              id="githubUrl"
              name="githubUrl"
              type="url"
              defaultValue={initial?.links?.github ?? ""}
              placeholder="https://github.com/..."
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="websiteUrl"
              className="text-xs font-medium text-muted-foreground"
            >
              Site web du projet
            </Label>
            <Input
              id="websiteUrl"
              name="websiteUrl"
              type="url"
              defaultValue={initial?.links?.website ?? ""}
              placeholder="https://..."
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="demoUrl"
              className="text-xs font-medium text-muted-foreground"
            >
              Lien Démo live
            </Label>
            <Input
              id="demoUrl"
              name="demoUrl"
              type="url"
              defaultValue={initial?.links?.demo ?? ""}
              placeholder="https://demo...."
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="videoUrl"
              className="text-xs font-medium text-muted-foreground"
            >
              Lien vidéo de présentation
            </Label>
            <Input
              id="videoUrl"
              name="videoUrl"
              type="url"
              defaultValue={initial?.links?.video ?? ""}
              placeholder="https://youtube.com/..."
            />
          </div>
        </div>
      </div>

      {/* Images */}
      <div className="space-y-3 pt-2 border-t">
        <h2 className="text-sm font-semibold flex items-center gap-1.5">
          <Upload className="h-4 w-4" />
          Visuels du projet
        </h2>

        <CloudinaryUploader
          name="coverImage"
          label="Image de couverture"
          multiple={false}
          folder="projects/covers"
          defaultValue={coverDefault}
          description="Format paysage recommandé (1200×630). Sera affichée en haut de la page projet."
        />

        <CloudinaryUploader
          name="secondaryImages"
          label="Galerie d'images supplémentaires"
          multiple={true}
          maxFiles={10}
          folder="projects/gallery"
          defaultValue={galleryDefault}
          description="Ces images apparaîtront à la fin de la page projet, dans une galerie."
        />
      </div>

      {/* Métadonnées JSON optionnelles */}
      <div className="space-y-1.5 pt-2 border-t">
        <Label htmlFor="metadata">
          Métadonnées techniques (JSON optionnel)
        </Label>
        <textarea
          id="metadata"
          name="metadata"
          rows={3}
          value={metadataJson}
          onChange={(e) => setMetadataJson(e.target.value)}
          placeholder='{"promotion": "L3", "encadrant": "Prof. Dupont"}'
          className="w-full rounded-md border bg-background px-3 py-2 font-mono text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {/* Bouton de soumission */}
      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {isPending
            ? isEdit
              ? "Enregistrement..."
              : "Publication en cours..."
            : isEdit
              ? "Enregistrer les modifications"
              : "Publier le projet"}
        </Button>
      </div>
    </form>
  );
}