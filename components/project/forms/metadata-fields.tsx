"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DEPARTMENT_LABEL,
  PROJECT_FIELDS,
  type ProjectDepartment,
  type ProjectField,
} from "@/lib/innovations";


export function MetadataFields({
  department,
  metadata,
}: {
  department: ProjectDepartment;
  metadata?: Record<string, any> | null;
}) {
  const m = metadata ?? {};
  const fields = PROJECT_FIELDS[department];

  return (
    <fieldset className="space-y-4 rounded-lg border bg-muted/30 p-4">
      <div className="px-2 text-sm font-semibold">
        Fiche technique pour {DEPARTMENT_LABEL[department]}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((f) => (
          <FieldInput key={f.key} field={f} value={m[f.key]} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Les champs de type « liste » acceptent plusieurs valeurs séparées par
        des virgules.
      </p>
    </fieldset>
  );
}

function FieldInput({ field, value }: { field: ProjectField; value: any }) {
  const name = `metadata.${field.key}`;
  const initial = Array.isArray(value)
    ? value.join(", ")
    : value === undefined || value === null
      ? ""
      : String(value);

  return (
    <div className="space-y-1.5">
      <Label htmlFor={name} className="text-xs">
        {field.label}
        {field.required && <span className="text-destructive"> *</span>}
      </Label>

      {field.type === "textarea" ? (
        <textarea
          id={name}
          name={name}
          defaultValue={initial}
          placeholder={field.placeholder}
          rows={3}
          className="w-full rounded-md border bg-background px-3 py-2 text-sm"
        />
      ) : (
        <Input
          id={name}
          name={name}
          type={field.type === "number" ? "number" : "text"}
          defaultValue={initial}
          placeholder={field.placeholder}
          required={field.required}
        />
      )}
    </div>
  );
}