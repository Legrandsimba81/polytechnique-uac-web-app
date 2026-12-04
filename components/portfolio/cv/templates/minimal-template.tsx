import { CvData } from "../cv-types";

export function MinimalTemplate({ data }: { data: CvData }) {
  const { basics, experiences, education, skills, projects, certifications } = data;
  const allSkills = [
    ...(skills.languages ?? []),
    ...(skills.frameworks ?? []),
    ...(skills.tools ?? []),
  ];

  return (
    <div
      className="cv-template mx-auto bg-white text-black"
      style={{
        maxWidth: "800px",
        padding: "48px 40px",
        fontFamily: "Georgia, 'Times New Roman', serif",
      }}
    >
      {/* Header */}
      <header style={{ textAlign: "center", marginBottom: 24 }}>
        <h1 style={{ fontSize: 30, fontWeight: 400, letterSpacing: "0.02em", lineHeight: 1.1 }}>
          {basics.fullName || "Votre nom"}
        </h1>
        {basics.headline && (
          <p style={{ fontSize: 13, fontStyle: "italic", color: "#525252", marginTop: 4 }}>
            {basics.headline}
          </p>
        )}
        <div
          style={{
            marginTop: 10,
            fontSize: 11,
            color: "#404040",
            display: "flex",
            justifyContent: "center",
            flexWrap: "wrap",
            gap: 14,
          }}
        >
          {basics.email && <span>{basics.email}</span>}
          {basics.phone && <span>{basics.phone}</span>}
          {basics.location && <span>{basics.location}</span>}
          {basics.website && <span>{basics.website}</span>}
        </div>
      </header>

      <hr style={{ border: 0, borderTop: "1px solid #111", margin: "0 0 20px" }} />

      {basics.summary && (
        <MinSection title="Profil">
          <p style={bodyStyle}>{basics.summary}</p>
        </MinSection>
      )}

      {experiences.length > 0 && (
        <MinSection title="Expériences professionnelles">
          {experiences.map((e) => (
            <div key={e.id} style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <div>
                  <strong style={{ fontSize: 13 }}>{e.role}</strong>
                  <span style={{ fontSize: 12, color: "#404040" }}>
                    {e.company ? ` — ${e.company}` : ""}
                    {e.location ? `, ${e.location}` : ""}
                  </span>
                </div>
                <span style={{ fontSize: 11, color: "#525252", whiteSpace: "nowrap" }}>
                  {e.startDate}{e.endDate ? `–${e.endDate}` : "–Présent"}
                </span>
              </div>
              {e.bullets.filter(Boolean).length > 0 && (
                <ul style={{ margin: "4px 0 0 18px", padding: 0, ...bodyStyle }}>
                  {e.bullets.filter(Boolean).map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </MinSection>
      )}

      {education.length > 0 && (
        <MinSection title="Formation">
          {education.map((ed) => (
            <div key={ed.id} style={{ marginBottom: 8, display: "flex", justifyContent: "space-between", gap: 8 }}>
              <div>
                <strong style={{ fontSize: 13 }}>{ed.degree}</strong>
                <div style={{ fontSize: 12, color: "#404040" }}>
                  {ed.school}{ed.mention ? ` — ${ed.mention}` : ""}
                </div>
              </div>
              <span style={{ fontSize: 11, color: "#525252" }}>{ed.year}</span>
            </div>
          ))}
        </MinSection>
      )}

      {allSkills.length > 0 && (
        <MinSection title="Compétences">
          <p style={bodyStyle}>{allSkills.join(" · ")}</p>
        </MinSection>
      )}

      {skills.spoken && skills.spoken.length > 0 && (
        <MinSection title="Langues">
          <p style={bodyStyle}>
            {skills.spoken.map((s) => `${s.lang} (${s.level})`).join(" · ")}
          </p>
        </MinSection>
      )}

      {projects.length > 0 && (
        <MinSection title="Projets">
          {projects.map((p) => (
            <div key={p.id} style={{ marginBottom: 8 }}>
              <strong style={{ fontSize: 13 }}>{p.title}</strong>
              {p.description && <div style={bodyStyle}>{p.description}</div>}
              {p.url && <div style={{ fontSize: 11, color: "#525252" }}>{p.url}</div>}
            </div>
          ))}
        </MinSection>
      )}

      {certifications && certifications.length > 0 && (
        <MinSection title="Certifications">
          {certifications.map((c) => (
            <div key={c.id} style={{ ...bodyStyle, marginBottom: 4 }}>
              <strong>{c.name}</strong> — {c.issuer} ({c.year})
            </div>
          ))}
        </MinSection>
      )}
    </div>
  );
}

const bodyStyle: React.CSSProperties = {
  fontSize: 12,
  lineHeight: 1.6,
  color: "#262626",
  margin: "2px 0",
};

function MinSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ marginBottom: 18 }}>
      <h2
        style={{
          fontSize: 12,
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.15em",
          marginBottom: 8,
          color: "#000",
        }}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}