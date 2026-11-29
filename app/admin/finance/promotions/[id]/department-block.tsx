"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  ChevronDown,
  MoreVertical,
  Pencil,
  Trash2,
  Plus,
  AlertCircle,
  Upload,
  X,
  FileSpreadsheet,
  Download,
  CheckCircle2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  createStudent,
  deleteDepartment,
  deleteStudent,
  importStudentsCSV,
  updateStudent,
  type ImportResult,
} from "../../actions";

type Student = {
  id: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
};

// ─── Menu 3 points pour chaque étudiant ───────────────
function StudentMenu({
  onEdit,
  onDelete,
  disabled,
}: {
  onEdit: () => void;
  onDelete: () => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setOpen((v) => !v)}
        disabled={disabled}
        aria-label="Actions"
        aria-expanded={open}
      >
        <MoreVertical className="h-4 w-4" />
      </Button>

      {open && (
        <div
          className="absolute right-0 top-full z-20 mt-1 w-40 rounded-lg border bg-popover p-1 shadow-lg"
          role="menu"
        >
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onEdit();
            }}
            className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-sm transition hover:bg-accent"
            role="menuitem"
          >
            <Pencil className="h-3.5 w-3.5" />
            Modifier
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
            className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-sm text-destructive transition hover:bg-destructive/10"
            role="menuitem"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Supprimer
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Formulaire d'ajout manuel ────────────────────────
function SingleAddForm({
  promotionId,
  departmentId,
  onAdd,
  onClose,
  pending,
}: {
  promotionId: string;
  departmentId: string;
  onAdd: (fd: FormData) => void;
  onClose: () => void;
  pending: boolean;
}) {
  return (
    <div className="rounded-lg border p-3 bg-muted/30">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-medium flex items-center gap-1">
          <Plus className="h-4 w-4" /> Ajouter un étudiant
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Fermer"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onAdd(new FormData(e.currentTarget));
          e.currentTarget.reset();
        }}
        className="grid gap-2 sm:grid-cols-4"
      >
        <input type="hidden" name="promotionId" value={promotionId} />
        <input type="hidden" name="departmentId" value={departmentId} />
        <Input name="lastName" placeholder="Nom" required disabled={pending} />
        <Input name="middleName" placeholder="Postnom" disabled={pending} />
        <Input name="firstName" placeholder="Prénom" required disabled={pending} />
        <Button type="submit" disabled={pending}>
          {pending ? "…" : "Ajouter"}
        </Button>
      </form>
    </div>
  );
}

// ─── Formulaire d'import CSV ──────────────────────────
function CsvImportForm({
  promotionId,
  departmentId,
  onClose,
  pending,
  startTransition,
}: {
  promotionId: string;
  departmentId: string;
  onClose: () => void;
  pending: boolean;
  startTransition: (cb: () => void) => void;
}) {
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function downloadTemplate() {
    const csv =
      "\uFEFF" +
      "Nom,Postnom,Prénom\n" +
      "Kabeya,Jean,Patrick\n" +
      "Mutombo,,Marie\n" +
      "Nkosi,Albert,Paul\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "modele-etudiants.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get("file") as File | null;
    if (!file || file.size === 0) {
      setError("Veuillez sélectionner un fichier CSV.");
      return;
    }

    setError(null);
    setResult(null);
    startTransition(async () => {
      try {
        const res = await importStudentsCSV(fd);
        setResult(res);
        if (fileInputRef.current) fileInputRef.current.value = "";
        setFileName(null);
      } catch (err: any) {
        setError(err?.message ?? "Erreur lors de l'import.");
      }
    });
  }

  return (
    <div className="rounded-lg border p-3 bg-muted/30 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium flex items-center gap-1">
          <FileSpreadsheet className="h-4 w-4" /> Importer depuis CSV
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onClose}
          aria-label="Fermer"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Format */}
      <div className="rounded-md border bg-background p-2 text-xs text-muted-foreground space-y-1">
        <p>
          Format attendu :{" "}
          <code className="rounded bg-muted px-1">Nom,Postnom,Prénom</code>{" "}
          (ou <code className="rounded bg-muted px-1">Nom,Prénom</code> si pas
          de postnom).
        </p>
        <p>
          Séparateur <code>,</code> ou <code>;</code> — encodage UTF-8 — ligne
          d'en-tête optionnelle.
        </p>
        <button
          type="button"
          onClick={downloadTemplate}
          className="inline-flex items-center gap-1 text-primary underline hover:no-underline"
        >
          <Download className="h-3 w-3" /> Télécharger un modèle CSV
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2">
        <input type="hidden" name="promotionId" value={promotionId} />
        <input type="hidden" name="departmentId" value={departmentId} />
        <Input
          ref={fileInputRef}
          name="file"
          type="file"
          accept=".csv,text/csv"
          disabled={pending}
          onChange={(e) => setFileName(e.target.files?.[0]?.name ?? null)}
          className="text-xs"
        />
        {fileName && (
          <p className="text-xs text-muted-foreground">
            Fichier sélectionné : <strong>{fileName}</strong>
          </p>
        )}
        <Button type="submit" disabled={pending} className="w-full sm:w-auto">
          <Upload className="h-4 w-4 mr-1" />
          {pending ? "Import en cours…" : "Importer le fichier"}
        </Button>
      </form>

      {/* Erreur globale */}
      {error && (
        <div className="flex gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-2 text-xs text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Résultat */}
      {result && (
        <div className="rounded-md border border-primary/30 bg-primary/5 p-3 space-y-2 text-sm">
          <div className="flex items-center gap-2 font-medium text-primary">
            <CheckCircle2 className="h-4 w-4" />
            Import terminé
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-md bg-background p-2">
              <p className="text-muted-foreground">Importés</p>
              <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {result.imported}
              </p>
            </div>
            <div className="rounded-md bg-background p-2">
              <p className="text-muted-foreground">Ignorés</p>
              <p className="text-lg font-bold text-orange-500">{result.skipped}</p>
            </div>
            <div className="rounded-md bg-background p-2">
              <p className="text-muted-foreground">Total</p>
              <p className="text-lg font-bold">{result.total}</p>
            </div>
          </div>
          {result.errors.length > 0 && (
            <details className="text-xs">
              <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                Voir les {result.errors.length} erreur(s)
              </summary>
              <ul className="mt-2 space-y-1 max-h-40 overflow-auto rounded-md bg-background p-2">
                {result.errors.map((e, i) => (
                  <li key={i} className="text-destructive">
                    • {e}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Composant principal ──────────────────────────────
export function DepartmentBlock({
  departmentId,
  departmentName,
  promotionId,
  students,
}: {
  departmentId: string;
  departmentName: string;
  promotionId: string;
  students: Student[];
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [addMode, setAddMode] = useState<"single" | "csv" | null>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const addMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!addMenuOpen) return;
    const handler = (e: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) {
        setAddMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [addMenuOpen]);

  function openAddMode(mode: "single" | "csv") {
    setAddMenuOpen(false);
    if (!open) setOpen(true);
    setAddMode(mode);
    setError(null);
  }

  function handleAdd(fd: FormData) {
    setError(null);
    start(async () => {
      try {
        await createStudent(fd);
      } catch (e: any) {
        setError(e?.message ?? "Erreur lors de l'ajout.");
      }
    });
  }

  function handleUpdate(form: HTMLFormElement) {
    const fd = new FormData(form);
    setError(null);
    start(async () => {
      try {
        await updateStudent(fd);
        setEditing(null);
      } catch (e: any) {
        setError(e?.message ?? "Erreur lors de la mise à jour.");
      }
    });
  }

  function handleDeleteStudent(s: Student) {
    const fullName = `${s.lastName} ${s.middleName ?? ""} ${s.firstName}`
      .replace(/\s+/g, " ")
      .trim();
    if (
      !window.confirm(
        `Supprimer définitivement l'étudiant "${fullName}" ?\n\nSes contributions et dettes associées seront aussi supprimées.`
      )
    )
      return;
    setError(null);
    start(async () => {
      try {
        await deleteStudent(s.id, promotionId);
      } catch (e: any) {
        setError(e?.message ?? "Erreur lors de la suppression.");
      }
    });
  }

  function handleDeleteDepartment() {
    if (
      !window.confirm(
        `Supprimer le département "${departmentName}" et ses ${students.length} étudiant(s) ?\n\nCette action est irréversible.`
      )
    )
      return;
    setError(null);
    start(async () => {
      try {
        await deleteDepartment(departmentId, promotionId);
      } catch (e: any) {
        setError(e?.message ?? "Erreur lors de la suppression.");
      }
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex flex-1 items-center gap-2 text-left"
        >
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform",
              !open && "-rotate-90"
            )}
          />
          <CardTitle className="text-lg">{departmentName}</CardTitle>
          <Badge variant="secondary" className="ml-2">
            {students.length}
          </Badge>
        </button>

        <div className="flex items-center gap-1">
          {/* Dropdown Ajouter */}
          <div className="relative" ref={addMenuRef}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAddMenuOpen((v) => !v)}
              disabled={pending}
              aria-expanded={addMenuOpen}
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Ajouter
              <ChevronDown className="h-3 w-3 ml-1" />
            </Button>
            {addMenuOpen && (
              <div className="absolute right-0 top-full z-20 mt-1 w-52 rounded-lg border bg-popover p-1 shadow-lg">
                <button
                  type="button"
                  onClick={() => openAddMode("single")}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-sm transition hover:bg-accent"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Saisie manuelle
                </button>
                <button
                  type="button"
                  onClick={() => openAddMode("csv")}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-sm transition hover:bg-accent"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Importer depuis CSV
                </button>
              </div>
            )}
          </div>

          {/* Trash département */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleDeleteDepartment}
            disabled={pending}
            aria-label="Supprimer le département"
            title="Supprimer le département"
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <div className="flex gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-2 text-xs text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {open && (
          <>
            {/* Liste des étudiants */}
            <div className="rounded-lg border divide-y">
              {students.length === 0 && (
                <p className="p-3 text-sm text-muted-foreground">
                  Aucun étudiant.
                </p>
              )}
              {students.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between p-3"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {s.lastName} {s.middleName ?? ""} {s.firstName}
                    </p>
                  </div>
                  <StudentMenu
                    onEdit={() => {
                      setEditing(s);
                      setError(null);
                    }}
                    onDelete={() => handleDeleteStudent(s)}
                    disabled={pending}
                  />
                </div>
              ))}
            </div>

            {/* Formulaire d'ajout */}
            {addMode === "single" && (
              <SingleAddForm
                promotionId={promotionId}
                departmentId={departmentId}
                onAdd={handleAdd}
                onClose={() => setAddMode(null)}
                pending={pending}
              />
            )}

            {addMode === "csv" && (
              <CsvImportForm
                promotionId={promotionId}
                departmentId={departmentId}
                onClose={() => setAddMode(null)}
                pending={pending}
                startTransition={start}
              />
            )}

            {/* Formulaire d'édition */}
            {editing && (
              <div className="rounded-lg border p-3">
                <p className="text-sm font-medium mb-2">
                  Modifier {editing.lastName}
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleUpdate(e.currentTarget);
                  }}
                  className="grid gap-2 sm:grid-cols-4"
                >
                  <input type="hidden" name="id" value={editing.id} />
                  <input type="hidden" name="promotionId" value={promotionId} />
                  <input
                    type="hidden"
                    name="departmentId"
                    value={departmentId}
                  />
                  <Input
                    name="lastName"
                    defaultValue={editing.lastName}
                    required
                    disabled={pending}
                  />
                  <Input
                    name="middleName"
                    defaultValue={editing.middleName ?? ""}
                    disabled={pending}
                  />
                  <Input
                    name="firstName"
                    defaultValue={editing.firstName}
                    required
                    disabled={pending}
                  />
                  <div className="flex gap-2">
                    <Button type="submit" disabled={pending}>
                      {pending ? "…" : "Enregistrer"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setEditing(null)}
                      disabled={pending}
                    >
                      Annuler
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}