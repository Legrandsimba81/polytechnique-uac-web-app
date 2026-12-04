"use client";

import { useState, useTransition } from "react";
import {
  AlertCircle,
  Loader2,
  Plus,
  Trash2,
  ChevronDown,
  Eye,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CvPreview } from "./cv-preview";
import { AiButton } from "./ai-button";
import { CvData } from "./cv-types";
import {
  saveCvData,
  aiImprove,
  aiSummary,
  aiSkills,
  aiTranslate,
} from "@/app/profil/portfolio/cv/actions";

type ProjectOption = { id: string; title: string; slug: string; excerpt: string | null };

function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2);
}

export function CvEditorForm({
  initialData,
  initialTemplate,
  initialVisibility,
  portfolioId,
  projects,
  aiEnabled,
}: {
  initialData: CvData;
  initialTemplate: "modern" | "minimal";
  initialVisibility: "public" | "private";
  portfolioId: string;
  projects: ProjectOption[];
  aiEnabled: boolean;
}) {
  const [data, setData] = useState<CvData>(initialData);
  const [template, setTemplate] = useState<"modern" | "minimal">(initialTemplate);
  const [visibility, setVisibility] = useState<"public" | "private">(initialVisibility);
  const [showPreview, setShowPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, start] = useTransition();

  // ─── Mutations ────────────────────────────────
  function updBasics(patch: Partial<CvData["basics"]>) {
    setData((d) => ({ ...d, basics: { ...d.basics, ...patch } }));
  }
  function addExperience() {
    setData((d) => ({
      ...d,
      experiences: [
        ...d.experiences,
        { id: uid(), role: "", company: "", startDate: "", bullets: [""] },
      ],
    }));
  }
  function updExperience(i: number, patch: Partial<CvData["experiences"][number]>) {
    setData((d) => ({
      ...d,
      experiences: d.experiences.map((e, idx) => (idx === i ? { ...e, ...patch } : e)),
    }));
  }
  function removeExperience(i: number) {
    setData((d) => ({ ...d, experiences: d.experiences.filter((_, idx) => idx !== i) }));
  }
  function addBullet(i: number) {
    setData((d) => ({
      ...d,
      experiences: d.experiences.map((e, idx) =>
        idx === i ? { ...e, bullets: [...e.bullets, ""] } : e
      ),
    }));
  }
  function updBullet(i: number, j: number, value: string) {
    setData((d) => ({
      ...d,
      experiences: d.experiences.map((e, idx) =>
        idx === i
          ? { ...e, bullets: e.bullets.map((b, k) => (k === j ? value : b)) }
          : e
      ),
    }));
  }
  function removeBullet(i: number, j: number) {
    setData((d) => ({
      ...d,
      experiences: d.experiences.map((e, idx) =>
        idx === i ? { ...e, bullets: e.bullets.filter((_, k) => k !== j) } : e
      ),
    }));
  }
  function addEducation() {
    setData((d) => ({
      ...d,
      education: [...d.education, { id: uid(), degree: "", school: "", year: "" }],
    }));
  }
  function updEducation(i: number, patch: Partial<CvData["education"][number]>) {
    setData((d) => ({
      ...d,
      education: d.education.map((ed, idx) => (idx === i ? { ...ed, ...patch } : ed)),
    }));
  }
  function removeEducation(i: number) {
    setData((d) => ({ ...d, education: d.education.filter((_, idx) => idx !== i) }));
  }
  function updSkills(patch: Partial<CvData["skills"]>) {
    setData((d) => ({ ...d, skills: { ...d.skills, ...patch } }));
  }
  function addSpoken() {
    setData((d) => ({
      ...d,
      skills: {
        ...d.skills,
        spoken: [...(d.skills.spoken ?? []), { lang: "", level: "" }],
      },
    }));
  }
  function updSpoken(i: number, patch: Partial<{ lang: string; level: string }>) {
    setData((d) => ({
      ...d,
      skills: {
        ...d.skills,
        spoken: (d.skills.spoken ?? []).map((s, idx) =>
          idx === i ? { ...s, ...patch } : s
        ),
      },
    }));
  }
  function removeSpoken(i: number) {
    setData((d) => ({
      ...d,
      skills: { ...d.skills, spoken: (d.skills.spoken ?? []).filter((_, idx) => idx !== i) },
    }));
  }
  function addProjectFromExisting(p: ProjectOption) {
    setData((d) => ({
      ...d,
      projects: [
        ...d.projects,
        { id: uid(), title: p.title, description: p.excerpt ?? "", url: `/innovation/${p.slug}`, projectId: p.id },
      ],
    }));
  }
  function addBlankProject() {
    setData((d) => ({ ...d, projects: [...d.projects, { id: uid(), title: "" }] }));
  }
  function updProject(i: number, patch: Partial<CvData["projects"][number]>) {
    setData((d) => ({
      ...d,
      projects: d.projects.map((p, idx) => (idx === i ? { ...p, ...patch } : p)),
    }));
  }
  function removeProject(i: number) {
    setData((d) => ({ ...d, projects: d.projects.filter((_, idx) => idx !== i) }));
  }
  function addCertification() {
    setData((d) => ({
      ...d,
      certifications: [
        ...(d.certifications ?? []),
        { id: uid(), name: "", issuer: "", year: "" },
      ],
    }));
  }
  function updCertification(i: number, patch: Partial<{ name: string; issuer: string; year: string }>) {
    setData((d) => ({
      ...d,
      certifications: (d.certifications ?? []).map((c, idx) =>
        idx === i ? { ...c, ...patch } : c
      ),
    }));
  }
  function removeCertification(i: number) {
    setData((d) => ({
      ...d,
      certifications: (d.certifications ?? []).filter((_, idx) => idx !== i),
    }));
  }

  // ─── Submit ───────────────────────────────────
  function handleSubmit(formData: FormData) {
    setError(null);
    formData.set("data", JSON.stringify(data));
    formData.set("template", template);
    formData.set("visibility", visibility);

    start(async () => {
      try {
        await saveCvData(formData);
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

  const allSkills = [
    ...(data.skills.languages ?? []),
    ...(data.skills.frameworks ?? []),
    ...(data.skills.tools ?? []),
  ];

  return (
    <form action={handleSubmit} className="space-y-6">
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Configuration générale */}
      <Section title="Configuration">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label className="text-xs">Modèle de CV</Label>
            <div className="flex gap-2 mt-1">
              {(["modern", "minimal"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTemplate(t)}
                  className={`flex-1 rounded-md border-2 px-3 py-2 text-sm transition ${
                    template === t
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  {t === "modern" ? "Modern" : "Minimal"}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label className="text-xs">Visibilité du CV</Label>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as "public" | "private")}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            >
              <option value="public">Public — accessible via /portfolio/[slug]/cv</option>
              <option value="private">Privé — visible par vous et les admins</option>
            </select>
          </div>
        </div>
      </Section>

      {/* Basics */}
<Section title="Informations personnelles">
  <div className="grid gap-4 sm:grid-cols-2">
    <Field label="Nom complet *" value={data.basics.fullName} onChange={(v) => updBasics({ fullName: v })} />
    <Field label="Accroche" value={data.basics.headline ?? ""} onChange={(v) => updBasics({ headline: v })} placeholder="Ex. Étudiant en Génie Informatique" />
    <Field label="Email" type="email" value={data.basics.email ?? ""} onChange={(v) => updBasics({ email: v })} />
    <Field label="Téléphone" value={data.basics.phone ?? ""} onChange={(v) => updBasics({ phone: v })} />
    <Field label="Localisation" value={data.basics.location ?? ""} onChange={(v) => updBasics({ location: v })} />
    <Field label="Site web" type="url" value={data.basics.website ?? ""} onChange={(v) => updBasics({ website: v })} />
  </div>

  {/* Photo : simple champ URL (hérite de l'avatar portfolio par défaut) */}
  <div className="mt-4 space-y-1">
    <Label className="text-xs">URL de la photo (optionnel)</Label>
    <Input
      value={data.basics.photoUrl ?? ""}
      onChange={(e) => updBasics({ photoUrl: e.target.value })}
      placeholder="https://res.cloudinary.com/..."
    />
    <p className="text-[11px] text-muted-foreground">
      Par défaut, l&apos;avatar de votre portfolio est utilisé. Pour changer,
      modifiez votre avatar sur{" "}
      <a href="/profil/portfolio/edit" className="underline">
        la page portfolio
      </a>{" "}
      ou collez une URL ici.
    </p>
    {data.basics.photoUrl && (
      <img
        src={data.basics.photoUrl}
        alt=""
        className="mt-2 h-16 w-16 rounded-full object-cover border"
      />
    )}
  </div>

  <div className="mt-4">
    <div className="flex items-center justify-between">
      <Label className="text-xs">Résumé / Profil</Label>
      {aiEnabled && (
        <AiButton
          label="Générer avec l'IA"
          onRun={async () => {
            const r = await aiSummary({
              fullName: data.basics.fullName,
              headline: data.basics.headline,
              skills: allSkills,
              experienceSample: data.experiences[0]?.bullets.filter(Boolean)[0],
            });
            if (r.ok && r.result) updBasics({ summary: r.result });
            return r;
          }}
        />
      )}
    </div>
    <textarea
      value={data.basics.summary ?? ""}
      onChange={(e) => updBasics({ summary: e.target.value })}
      rows={4}
      className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
      placeholder="Quelques phrases pour vous présenter professionnellement."
    />
  </div>
</Section>

      {/* Expériences */}
      <Section
        title="Expériences"
        action={
          <Button type="button" size="sm" variant="outline" onClick={addExperience}>
            <Plus className="h-3.5 w-3.5 mr-1" /> Ajouter
          </Button>
        }
      >
        {data.experiences.length === 0 && (
          <p className="text-sm text-muted-foreground">Aucune expérience.</p>
        )}
        {data.experiences.map((exp, i) => (
          <div key={exp.id} className="rounded-lg border bg-muted/20 p-3 space-y-2">
            <div className="flex justify-end">
              <Button type="button" size="sm" variant="ghost" onClick={() => removeExperience(i)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Poste *" value={exp.role} onChange={(v) => updExperience(i, { role: v })} />
              <Field label="Entreprise" value={exp.company} onChange={(v) => updExperience(i, { company: v })} />
              <Field label="Début (ex. 01/2024)" value={exp.startDate} onChange={(v) => updExperience(i, { startDate: v })} />
              <Field label="Fin (vide = présent)" value={exp.endDate ?? ""} onChange={(v) => updExperience(i, { endDate: v })} />
              <Field label="Lieu" value={exp.location ?? ""} onChange={(v) => updExperience(i, { location: v })} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Points clés</Label>
                <Button type="button" size="sm" variant="ghost" onClick={() => addBullet(i)}>
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
              {exp.bullets.map((b, j) => (
                <div key={j} className="flex items-start gap-2">
                  <textarea
                    value={b}
                    onChange={(e) => updBullet(i, j, e.target.value)}
                    rows={2}
                    className="flex-1 rounded-md border bg-background px-3 py-1.5 text-sm"
                    placeholder="Ex. Développement d'une API REST..."
                  />
                  <div className="flex flex-col gap-1">
                    {aiEnabled && (
                      <AiButton
                        label="✨"
                        onRun={async () => {
                          const r = await aiImprove(b, exp.role);
                          if (r.ok && r.result) updBullet(i, j, r.result);
                          return r;
                        }}
                      />
                    )}
                    <Button type="button" size="sm" variant="ghost" onClick={() => removeBullet(i, j)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </Section>

      {/* Formation */}
      <Section
        title="Formation"
        action={
          <Button type="button" size="sm" variant="outline" onClick={addEducation}>
            <Plus className="h-3.5 w-3.5 mr-1" /> Ajouter
          </Button>
        }
      >
        {data.education.length === 0 && (
          <p className="text-sm text-muted-foreground">Aucune formation.</p>
        )}
        {data.education.map((ed, i) => (
          <div key={ed.id} className="rounded-lg border bg-muted/20 p-3">
            <div className="flex justify-end mb-2">
              <Button type="button" size="sm" variant="ghost" onClick={() => removeEducation(i)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Diplôme *" value={ed.degree} onChange={(v) => updEducation(i, { degree: v })} />
              <Field label="École / université" value={ed.school} onChange={(v) => updEducation(i, { school: v })} />
              <Field label="Année" value={ed.year} onChange={(v) => updEducation(i, { year: v })} placeholder="2024" />
              <Field label="Mention (optionnel)" value={ed.mention ?? ""} onChange={(v) => updEducation(i, { mention: v })} />
            </div>
          </div>
        ))}
      </Section>

      {/* Compétences */}
      <Section title="Compétences">
        <div className="grid gap-4 sm:grid-cols-3">
          <TagField
            label="Langages"
            value={data.skills.languages ?? []}
            onChange={(v) => updSkills({ languages: v })}
          />
          <TagField
            label="Frameworks"
            value={data.skills.frameworks ?? []}
            onChange={(v) => updSkills({ frameworks: v })}
          />
          <TagField
            label="Outils"
            value={data.skills.tools ?? []}
            onChange={(v) => updSkills({ tools: v })}
          />
        </div>
        {aiEnabled && (
          <div className="mt-3">
            <AiButton
              label="Suggérer avec l'IA"
              onRun={async () => {
                const ctx = data.experiences[0]?.bullets.filter(Boolean).join(" ") || data.basics.summary || "";
                const r = await aiSkills(ctx);
                if (r.ok && r.result) {
                  const suggested = r.result.split(",").map((s) => s.trim()).filter(Boolean);
                  updSkills({
                    languages: [...new Set([...(data.skills.languages ?? []), ...suggested])],
                  });
                }
                return r;
              }}
              title="Suggérer des compétences à partir du contexte"
            />
          </div>
        )}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <Label className="text-xs">Langues parlées</Label>
            <Button type="button" size="sm" variant="ghost" onClick={addSpoken}>
              <Plus className="h-3 w-3" />
            </Button>
          </div>
          {(data.skills.spoken ?? []).map((s, i) => (
            <div key={i} className="flex gap-2 mb-2">
              <Input
                value={s.lang}
                onChange={(e) => updSpoken(i, { lang: e.target.value })}
                placeholder="Français"
                className="flex-1"
              />
              <Input
                value={s.level}
                onChange={(e) => updSpoken(i, { level: e.target.value })}
                placeholder="Courant / B2"
                className="flex-1"
              />
              <Button type="button" size="sm" variant="ghost" onClick={() => removeSpoken(i)}>
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      </Section>

      {/* Projets */}
      <Section
        title="Projets"
        action={
          <div className="flex gap-2">
            {projects.length > 0 && (
              <select
                onChange={(e) => {
                  const p = projects.find((p) => p.id === e.target.value);
                  if (p) addProjectFromExisting(p);
                  e.target.value = "";
                }}
                className="rounded-md border bg-background px-3 py-1.5 text-sm"
                defaultValue=""
              >
                <option value="">Depuis mes projets...</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
            <Button type="button" size="sm" variant="outline" onClick={addBlankProject}>
              <Plus className="h-3.5 w-3.5 mr-1" /> Libre
            </Button>
          </div>
        }
      >
        {data.projects.length === 0 && (
          <p className="text-sm text-muted-foreground">
            Aucun projet. Ajoutez depuis vos projets publiés ou créez une entrée libre.
          </p>
        )}
        {data.projects.map((p, i) => (
          <div key={p.id} className="rounded-lg border bg-muted/20 p-3">
            <div className="flex justify-end mb-2">
              <Button type="button" size="sm" variant="ghost" onClick={() => removeProject(i)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
            <div className="space-y-3">
              <Field label="Titre *" value={p.title} onChange={(v) => updProject(i, { title: v })} />
              <div>
                <Label className="text-xs">Description</Label>
                <textarea
                  value={p.description ?? ""}
                  onChange={(e) => updProject(i, { description: e.target.value })}
                  rows={2}
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
                />
              </div>
              <Field label="Lien (optionnel)" value={p.url ?? ""} onChange={(v) => updProject(i, { url: v })} />
              {p.projectId && (
                <Badge variant="secondary" className="text-xs">
                  Lié à un projet publié
                </Badge>
              )}
            </div>
          </div>
        ))}
      </Section>

      {/* Certifications */}
      <Section
        title="Certifications (optionnel)"
        action={
          <Button type="button" size="sm" variant="outline" onClick={addCertification}>
            <Plus className="h-3.5 w-3.5 mr-1" /> Ajouter
          </Button>
        }
      >
        {(data.certifications ?? []).map((c, i) => (
          <div key={c.id} className="rounded-lg border bg-muted/20 p-3">
            <div className="flex justify-end mb-2">
              <Button type="button" size="sm" variant="ghost" onClick={() => removeCertification(i)}>
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Nom *" value={c.name} onChange={(v) => updCertification(i, { name: v })} />
              <Field label="Organisme" value={c.issuer} onChange={(v) => updCertification(i, { issuer: v })} />
              <Field label="Année" value={c.year} onChange={(v) => updCertification(i, { year: v })} />
            </div>
          </div>
        ))}
      </Section>

      {/* Actions finales */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t sticky bottom-0 bg-card py-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowPreview((v) => !v)}
        >
          <Eye className="h-4 w-4 mr-1" />
          {showPreview ? "Masquer l'aperçu" : "Aperçu"}
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isPending ? "Enregistrement..." : "Enregistrer le CV"}
        </Button>
      </div>

      {showPreview && (
        <div className="rounded-xl border bg-slate-100 dark:bg-slate-900 p-4 overflow-auto">
          <div className="bg-white shadow-lg mx-auto" style={{ maxWidth: 850 }}>
            <CvPreview data={data} template={template} />
          </div>
        </div>
      )}
    </form>
  );
}

// ─── Sous-composants ──────────────────────────
function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border bg-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

function TagField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const [text, setText] = useState(value.join(", "));
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(
            e.target.value
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          );
        }}
        placeholder="séparés par des virgules"
      />
    </div>
  );
}