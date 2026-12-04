import { CvData } from "../cv-types";
import { Mail, Phone, MapPin, Globe } from "lucide-react";

export function ModernTemplate({ data }: { data: CvData }) {
  const { basics, experiences, education, skills, projects, certifications } = data;
  const allSkills = [
    ...(skills.languages ?? []),
    ...(skills.frameworks ?? []),
    ...(skills.tools ?? []),
  ];

  return (
    <div
      className="cv-template mx-auto bg-white text-slate-900"
      style={{ maxWidth: "800px", padding: "32px" }}
    >
      {/* Header */}
      <header
        className="flex items-start gap-6 pb-5 mb-5"
        style={{ borderBottom: "3px solid #1e40af" }}
      >
        {basics.photoUrl && (
          <img
            src={basics.photoUrl}
            alt=""
            style={{
              width: 96,
              height: 96,
              borderRadius: "50%",
              objectFit: "cover",
              flexShrink: 0,
            }}
          />
        )}
        <div className="flex-1 min-w-0">
          <h1 style={{ fontSize: 28, fontWeight: 700, lineHeight: 1.1, color: "#1e3a8a" }}>
            {basics.fullName || "Votre nom"}
          </h1>
          {basics.headline && (
            <p style={{ fontSize: 14, color: "#475569", marginTop: 4 }}>
              {basics.headline}
            </p>
          )}
          <div
            style={{
              marginTop: 10,
              display: "flex",
              flexWrap: "wrap",
              gap: 14,
              fontSize: 12,
              color: "#475569",
            }}
          >
            {basics.email && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <Mail size={12} /> {basics.email}
              </span>
            )}
            {basics.phone && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <Phone size={12} /> {basics.phone}
              </span>
            )}
            {basics.location && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <MapPin size={12} /> {basics.location}
              </span>
            )}
            {basics.website && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <Globe size={12} /> {basics.website}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Summary */}
      {basics.summary && (
        <section style={{ marginBottom: 20 }}>
          <h2 style={sectionTitleStyle}>Profil</h2>
          <p style={{ fontSize: 13, lineHeight: 1.6, color: "#334155" }}>
            {basics.summary}
          </p>
        </section>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 24 }}>
        {/* Colonne gauche */}
        <div>
          {allSkills.length > 0 && (
            <SideSection title="Compétences">
              {skills.languages?.length ? (
                <SkillGroup label="Langages" items={skills.languages} />
              ) : null}
              {skills.frameworks?.length ? (
                <SkillGroup label="Frameworks" items={skills.frameworks} />
              ) : null}
              {skills.tools?.length ? (
                <SkillGroup label="Outils" items={skills.tools} />
              ) : null}
            </SideSection>
          )}

          {skills.spoken?.length ? (
            <SideSection title="Langues">
              {skills.spoken.map((s, i) => (
                <div key={i} style={{ fontSize: 12, marginBottom: 3, color: "#334155" }}>
                  <strong>{s.lang}</strong> — {s.level}
                </div>
              ))}
            </SideSection>
          ) : null}

          {certifications && certifications.length > 0 && (
            <SideSection title="Certifications">
              {certifications.map((c) => (
                <div key={c.id} style={{ fontSize: 12, marginBottom: 6, color: "#334155" }}>
                  <strong>{c.name}</strong>
                  <div style={{ fontSize: 11, color: "#64748b" }}>
                    {c.issuer} · {c.year}
                  </div>
                </div>
              ))}
            </SideSection>
          )}
        </div>

        {/* Colonne droite */}
        <div>
          {experiences.length > 0 && (
            <MainSection title="Expériences">
              {experiences.map((e) => (
                <div key={e.id} style={{ marginBottom: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <strong style={{ fontSize: 13 }}>{e.role}</strong>
                    <span style={{ fontSize: 11, color: "#64748b", whiteSpace: "nowrap" }}>
                      {e.startDate}{e.endDate ? ` → ${e.endDate}` : " → Présent"}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: "#475569", marginTop: 1 }}>
                    {e.company}{e.location ? ` · ${e.location}` : ""}
                  </div>
                  {e.bullets.filter(Boolean).length > 0 && (
                    <ul style={{ margin: "4px 0 0 18px", padding: 0, fontSize: 12, lineHeight: 1.5, color: "#334155" }}>
                      {e.bullets.filter(Boolean).map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </MainSection>
          )}

          {education.length > 0 && (
            <MainSection title="Formation">
              {education.map((ed) => (
                <div key={ed.id} style={{ marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <strong style={{ fontSize: 13 }}>{ed.degree}</strong>
                    <span style={{ fontSize: 11, color: "#64748b", whiteSpace: "nowrap" }}>
                      {ed.year}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: "#475569" }}>
                    {ed.school}{ed.mention ? ` · ${ed.mention}` : ""}
                  </div>
                </div>
              ))}
            </MainSection>
          )}

          {projects.length > 0 && (
            <MainSection title="Projets">
              {projects.map((p) => (
                <div key={p.id} style={{ marginBottom: 8 }}>
                  <strong style={{ fontSize: 13 }}>{p.title}</strong>
                  {p.description && (
                    <div style={{ fontSize: 12, color: "#475569", lineHeight: 1.5 }}>
                      {p.description}
                    </div>
                  )}
                  {p.url && (
                    <div style={{ fontSize: 11, color: "#1e40af" }}>{p.url}</div>
                  )}
                </div>
              ))}
            </MainSection>
          )}
        </div>
      </div>
    </div>
  );
}

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.05em",
  color: "#1e3a8a",
  marginBottom: 8,
  paddingBottom: 4,
  borderBottom: "1px solid #cbd5e1",
};

function MainSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ marginBottom: 18 }}>
      <h2 style={sectionTitleStyle}>{title}</h2>
      {children}
    </section>
  );
}

function SideSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ marginBottom: 16 }}>
      <h2 style={{ ...sectionTitleStyle, borderBottom: "1px solid #cbd5e1" }}>{title}</h2>
      {children}
    </section>
  );
}

function SkillGroup({ label, items }: { label: string; items: string[] }) {
  return (
    <div style={{ marginBottom: 8, fontSize: 12 }}>
      <div style={{ fontWeight: 600, color: "#1e3a8a", fontSize: 11, marginBottom: 2 }}>
        {label}
      </div>
      <div style={{ color: "#334155" }}>{items.join(", ")}</div>
    </div>
  );
}