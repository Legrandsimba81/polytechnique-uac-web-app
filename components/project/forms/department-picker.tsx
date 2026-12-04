"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DEPARTMENTS,
  DEPARTMENT_META,
  DEFAULT_PROJECT_TYPES,
  type Department,
} from "./types";

export function DepartmentPicker({
  initialDepartment,
  initialProjectType,
  initialTitle,
  onContinue,
}: {
  initialDepartment?: Department;
  initialProjectType?: string;
  initialTitle?: string;
  onContinue: (data: {
    department: Department;
    projectType: string;
    title: string;
  }) => void;
}) {
  const [department, setDepartment] = useState<Department>(
    initialDepartment ?? "GENIE_INFORMATIQUE"
  );
  const [projectType, setProjectType] = useState<string>(
    initialProjectType ??
      DEFAULT_PROJECT_TYPES[initialDepartment ?? "GENIE_INFORMATIQUE"][0]
  );
  const [title, setTitle] = useState(initialTitle ?? "");
  const [error, setError] = useState<string | null>(null);

  function pick(nextDept: Department) {
    setDepartment(nextDept);
    if (!DEFAULT_PROJECT_TYPES[nextDept].includes(projectType)) {
      setProjectType(DEFAULT_PROJECT_TYPES[nextDept][0]);
    }
  }

  function handleContinue() {
    if (title.trim().length < 3) {
      setError("Le titre doit contenir au moins 3 caractères.");
      return;
    }
    setError(null);
    onContinue({ department, projectType, title: title.trim() });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">1. Choisissez un département</h2>
        <p className="text-sm text-muted-foreground">
          Le formulaire s&apos;adaptera au département sélectionné.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {DEPARTMENTS.map((d) => {
          const meta = DEPARTMENT_META[d];
          const selected = department === d;
          return (
            <button
              key={d}
              type="button"
              onClick={() => pick(d)}
              className={cn(
                "flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-center transition",
                selected
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-border hover:border-primary/40 hover:bg-accent"
              )}
            >
              {/* <span className="text-3xl">{meta.emoji}</span> */}
              <span className="text-sm font-medium">{meta.label}</span>
              <span className="text-[11px] text-muted-foreground line-clamp-2">
                {meta.description}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="setup-type">
            Type de projet <span className="text-destructive">*</span>
          </Label>
          <select
            id="setup-type"
            value={projectType}
            onChange={(e) => setProjectType(e.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm"
          >
            {DEFAULT_PROJECT_TYPES[department].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="setup-title">
            Titre du projet <span className="text-destructive">*</span>
          </Label>
          <Input
            id="setup-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleContinue())}
            placeholder="Ex. Système intelligent de suivi énergétique"
            minLength={3}
          />
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex justify-end">
        <Button type="button" onClick={handleContinue}>
          Continuer <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}