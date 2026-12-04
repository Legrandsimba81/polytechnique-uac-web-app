"use client";

import { useState, useTransition } from "react";
import { ArrowLeft, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  DEPARTMENT_META,
  DEFAULT_PROJECT_TYPES,
  type Department,
  type InitialProject,
} from "./types";
import { DepartmentPicker } from "./department-picker";
import { MetadataFields } from "./metadata-fields";
import { CommonFields } from "./shared/common-fields";
import { Model3DUploader } from "@/components/upload/model3d-uploader";
import {
  PROJECT_FIELDS,
  SUPPORTS_MODEL_3D,
} from "@/lib/innovations";
import { CollaboratorsPicker } from "./shared/collaborators-picker";

type Step = "setup" | "form";

export function ProjectFormShell({
  action,
  initial,
  isEdit = false,
}: {
  action: (formData: FormData) => void | Promise<void>;
  initial?: InitialProject;
  isEdit?: boolean;
}) {
  const [step, setStep] = useState<Step>(isEdit ? "form" : "setup");
  const [department, setDepartment] = useState<Department>(
    initial?.department ?? "GENIE_INFORMATIQUE"
  );
  const [projectType, setProjectType] = useState<string>(
    initial?.projectType ?? DEFAULT_PROJECT_TYPES.GENIE_INFORMATIQUE[0]
  );
  const [title, setTitle] = useState(initial?.title ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleContinue(data: { department: Department; projectType: string; title: string }) {
    setDepartment(data.department);
    setProjectType(data.projectType);
    setTitle(data.title);
    setStep("form");
  }

  function handleSubmit(formData: FormData) {
    setError(null);

    // 1. Validation du contenu HTML
    const rawContent = String(formData.get("content") ?? "").trim();
    const stripped = rawContent.replace(/<[^>]*>/g, "").trim();
    if (stripped.length < 10) {
      setError("La description détaillée doit contenir au moins 10 caractères.");
      return;
    }

    // 2. Agrégation des champs `metadata.*` (avec split des tags)
    const fieldsByKey = Object.fromEntries(
      PROJECT_FIELDS[department].map((f) => [f.key, f])
    );
    const metadata: Record<string, any> = {};
    for (const [key, value] of Array.from(formData.entries())) {
      if (!key.startsWith("metadata.")) continue;
      const k = key.slice("metadata.".length);
      const raw = String(value).trim();
      formData.delete(key);
      if (!raw) continue;
      if (fieldsByKey[k]?.type === "tags") {
        const arr = raw.split(",").map((s) => s.trim()).filter(Boolean);
        if (arr.length) metadata[k] = arr;
      } else {
        metadata[k] = raw;
      }
    }
    formData.set("metadata", JSON.stringify(metadata));

    startTransition(async () => {
      try {
        await action(formData);
      } catch (err) {
        if (
          err &&
          typeof err === "object" &&
          "digest" in err &&
          typeof (err as { digest?: unknown }).digest === "string" &&
          (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
        ) {
          throw err;
        }
        setError(err instanceof Error ? err.message : "Une erreur est survenue.");
      }
    });
  }

  // ─── Étape A ────────────────────────────────────────
  if (step === "setup") {
    return (
      <div className="rounded-xl border bg-card p-6">
        <DepartmentPicker
          initialDepartment={department}
          initialProjectType={projectType}
          initialTitle={title}
          onContinue={handleContinue}
        />
      </div>
    );
  }

  // ─── Étape B ────────────────────────────────────────
  const meta = DEPARTMENT_META[department];
  const supports3D = SUPPORTS_MODEL_3D[department];

  return (
    <form action={handleSubmit} className="space-y-6 rounded-xl border bg-card p-6">
      {isEdit && initial && <input type="hidden" name="id" value={initial.id} />}

      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/40 p-3">
        <button
          type="button"
          onClick={() => setStep("setup")}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Changer
        </button>
        <Badge>
           {meta.label}
        </Badge>
        <Badge variant="outline">{projectType}</Badge>
        <span className="ml-auto max-w-[55%] truncate text-xs text-muted-foreground">
          {title}
        </span>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <input type="hidden" name="department" value={department} />
      <input type="hidden" name="projectType" value={projectType} />

      {/* Titre */}
      <div className="space-y-1.5">
        <Label htmlFor="title">
          Titre du projet <span className="text-destructive">*</span>
        </Label>
        <Input
          id="title"
          name="title"
          required
          minLength={3}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      {/* Champs spécifiques au département (générique) */}
      <MetadataFields department={department} metadata={initial?.metadata} />

      {/* Maquette 3D (Archi / Civil uniquement) */}
      {supports3D && (
        <div className="space-y-3 pt-2 border-t">
          <h2 className="text-sm font-semibold">Maquette 3D</h2>
          <Model3DUploader
            name="model3d"
            defaultValue={
              initial?.model3dUrl
                ? {
                  url: initial.model3dUrl,
                  publicId: initial.model3dPublicId ?? "",
                  format: (initial.model3dFormat as "glb" | "gltf") ?? "glb",
                }
                : undefined
            }
          />
        </div>
      )}

      {/* Collaborateurs */}
      <div className="space-y-3 pt-2 border-t">
        <h2 className="text-sm font-semibold">Collaborateurs (optionnel)</h2>
        <CollaboratorsPicker
          name="collaborators"
          initial={(initial?.collaborators ?? []).map((c) => ({
            userId: c.userId,
            name: c.name,
            email: c.email,
            image: c.image,
            roleLabel: c.roleLabel ?? "",
          }))}
        />
      </div>

      {/* Champs communs */}
      <CommonFields initial={initial} />

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isPending
            ? isEdit ? "Enregistrement..." : "Publication en cours..."
            : isEdit ? "Enregistrer les modifications" : "Publier le projet"}
        </Button>
      </div>
    </form>
  );
}