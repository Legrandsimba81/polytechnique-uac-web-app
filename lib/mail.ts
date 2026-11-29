import nodemailer from "nodemailer";

const ADMIN_NOTIFICATION_EMAIL = "legransimba81@gmail.com";

if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
  console.error("[mail] Variables SMTP manquantes.");
}

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT ?? 587),
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Gmail exige from = SMTP_USER
const FROM_ADDRESS =
  process.env.MAIL_FROM || process.env.SMTP_USER || "no-reply@polytechnique.cd";
const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

// ─── Templates ─────────────────────────────────────

const layout = (body: string) => `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f5f5f5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.05);">
          <tr>
            <td style="padding:24px 32px;border-bottom:1px solid #eaeaea;background:#1e40af;">
              <a href="${SITE_URL}" style="color:#ffffff;text-decoration:none;font-size:18px;font-weight:700;letter-spacing:-0.3px;">
                Comité des Étudiants — Polytechnique
              </a>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              ${body}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px;border-top:1px solid #eaeaea;background:#fafafa;text-align:center;font-size:12px;color:#888;">
              <p style="margin:0 0 8px;">
                Vous recevez cet email car vous êtes inscrit sur la plateforme du comité.
              </p>
              <p style="margin:0;">
                <a href="${SITE_URL}/profil" style="color:#1e40af;text-decoration:none;">
                  Gérer mes préférences
                </a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

export type ArticleNotificationData = {
  title: string;
  slug: string;
  excerpt?: string | null;
  coverImage?: string | null;
  categoryName?: string | null;
  authorName: string;
};

export type ProjectNotificationData = {
  title: string;
  slug: string;
  excerpt?: string | null;
  coverImage?: string | null;
  departmentLabel: string;
  projectTypeLabel: string;
  authorName: string;
};

function articleTemplate(name: string, data: ArticleNotificationData) {
  const url = `${SITE_URL}/articles/${data.slug}`;
  const cover = data.coverImage
    ? data.coverImage.startsWith("http")
      ? data.coverImage
      : `${SITE_URL}${data.coverImage}`
    : null;

  return layout(`
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Nouvel article publié 📰</h2>
    <p style="margin:0 0 24px;color:#666;font-size:14px;">
      Bonjour ${name}, un nouvel article vient d'être publié sur la plateforme.
    </p>

    ${
      cover
        ? `<img src="${cover}" alt="" style="width:100%;height:200px;object-fit:cover;border-radius:8px;margin-bottom:20px;" />`
        : ""
    }

    ${
      data.categoryName
        ? `<span style="display:inline-block;background:#e0e7ff;color:#1e40af;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:600;margin-bottom:10px;">${data.categoryName}</span>`
        : ""
    }

    <h3 style="margin:0 0 10px;color:#0f172a;font-size:18px;line-height:1.3;">
      ${data.title}
    </h3>

    ${
      data.excerpt
        ? `<p style="margin:0 0 20px;color:#555;font-size:14px;line-height:1.6;">${data.excerpt}</p>`
        : ""
    }

    <p style="margin:0 0 8px;color:#888;font-size:12px;">
      Par ${data.authorName}
    </p>

    <a href="${url}" style="display:inline-block;background:#1e40af;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:600;margin-top:16px;">
      Lire l'article →
    </a>
  `);
}

function projectTemplate(name: string, data: ProjectNotificationData) {
  const url = `${SITE_URL}/innovation/${data.slug}`;
  const cover = data.coverImage
    ? data.coverImage.startsWith("http")
      ? data.coverImage
      : `${SITE_URL}${data.coverImage}`
    : null;

  return layout(`
    <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Nouveau projet d'innovation 💡</h2>
    <p style="margin:0 0 24px;color:#666;font-size:14px;">
      Bonjour ${name}, un étudiant vient de publier un nouveau projet.
    </p>

    ${
      cover
        ? `<img src="${cover}" alt="" style="width:100%;height:200px;object-fit:cover;border-radius:8px;margin-bottom:20px;" />`
        : ""
    }

    <div style="margin-bottom:12px;">
      <span style="display:inline-block;background:#f0f9ff;color:#0369a1;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:600;margin-right:6px;">
        ${data.departmentLabel}
      </span>
      <span style="display:inline-block;background:#f3f4f6;color:#374151;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:600;">
        ${data.projectTypeLabel}
      </span>
    </div>

    <h3 style="margin:0 0 10px;color:#0f172a;font-size:18px;line-height:1.3;">
      ${data.title}
    </h3>

    ${
      data.excerpt
        ? `<p style="margin:0 0 20px;color:#555;font-size:14px;line-height:1.6;">${data.excerpt}</p>`
        : ""
    }

    <p style="margin:0 0 8px;color:#888;font-size:12px;">
      Par ${data.authorName}
    </p>

    <a href="${url}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:600;margin-top:16px;">
      Découvrir le projet →
    </a>
  `);
}

// ─── Envois individuels (existants) ────────────────

export async function sendVerificationCodeEmail(to: string, code: string) {
  await transporter.sendMail({
    from: FROM_ADDRESS,
    to,
    subject: `Code de vérification : ${code}`,
    html: layout(`
      <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Vérification de votre e-mail</h2>
      <p style="margin:0 0 20px;color:#666;font-size:14px;">
        Voici votre code à 4 chiffres (valable 15 minutes) :
      </p>
      <p style="font-size:36px;font-weight:700;letter-spacing:12px;margin:24px 0;text-align:center;color:#1e40af;">
        ${code}
      </p>
      <p style="color:#888;font-size:12px;">
        Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.
      </p>
    `),
  });
}

export async function sendWelcomeEmail(to: string, name?: string | null) {
  const displayName = name?.trim() || "Membre";
  await transporter.sendMail({
    from: FROM_ADDRESS,
    to,
    subject: "Bienvenue sur la plateforme de Polytechnique",
    html: layout(`
      <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Bienvenue, ${displayName} !</h2>
      <p style="margin:0 0 16px;color:#555;font-size:14px;line-height:1.6;">
        Votre compte est maintenant actif. Vous pouvez dès à présent :
      </p>
      <ul style="margin:0 0 20px;padding-left:20px;color:#555;font-size:14px;line-height:1.8;">
        <li>Explorer les projets d'innovation</li>
        <li>Lire les articles publiés par le comité</li>
        <li>Suivre la transparence financière</li>
      </ul>
      <a href="${SITE_URL}" style="display:inline-block;background:#1e40af;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:600;">
        Accéder à la plateforme →
      </a>
    `),
  });
}

export async function sendAdminAccountActivityEmail(params: {
  eventType: "NEW_ACCOUNT" | "GOOGLE_SIGNIN";
  provider: "credentials" | "google";
  userName?: string | null;
  userEmail?: string | null;
  userPhone?: string | null;
}) {
  const { eventType, provider, userName, userEmail, userPhone } = params;
  const isNewAccount = eventType === "NEW_ACCOUNT";
  const subject = isNewAccount
    ? `Nouveau compte (${provider === "google" ? "Google" : "Email/Tél"}) : ${userEmail ?? userPhone ?? userName ?? "Utilisateur"}`
    : `Connexion Google : ${userEmail ?? userName ?? "Utilisateur"}`;

  await transporter.sendMail({
    from: FROM_ADDRESS,
    to: ADMIN_NOTIFICATION_EMAIL,
    subject,
    html: layout(`
      <h2 style="margin:0 0 16px;color:#0f172a;font-size:20px;">
        ${isNewAccount ? "Création d'un nouveau compte" : "Connexion via Google"}
      </h2>
      <ul style="margin:0;padding-left:20px;color:#555;font-size:14px;line-height:1.8;">
        <li><strong>Méthode :</strong> ${provider === "google" ? "Google OAuth" : "Inscription classique"}</li>
        <li><strong>Nom :</strong> ${userName ?? "—"}</li>
        <li><strong>E-mail :</strong> ${userEmail ?? "—"}</li>
        <li><strong>Téléphone :</strong> ${userPhone ?? "—"}</li>
        <li><strong>Date :</strong> ${new Date().toLocaleString("fr-FR", { timeZone: "Africa/Lubumbashi" })}</li>
      </ul>
    `),
  });
}

// ─── Envois en masse ───────────────────────────────

type Recipient = { email: string; name: string | null };
type BulkResult = { sent: number; failed: number; errors: string[] };

const BATCH_SIZE = 10;
const BATCH_DELAY_MS = 1500;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function sendBulk(
  recipients: Recipient[],
  buildSubject: () => string,
  buildHtml: (name: string) => string,
  label: string
): Promise<BulkResult> {
  const result: BulkResult = { sent: 0, failed: 0, errors: [] };

  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    const batch = recipients.slice(i, i + BATCH_SIZE);

    await Promise.allSettled(
      batch.map(async (r) => {
        try {
          await transporter.sendMail({
            from: FROM_ADDRESS,
            to: r.email,
            subject: buildSubject(),
            html: buildHtml(r.name?.trim() || "Membre"),
          });
          result.sent++;
        } catch (err: any) {
          result.failed++;
          result.errors.push(`${r.email} : ${err?.message ?? "erreur"}`);
        }
      })
    );

    // Pause entre les batches pour respecter les limites SMTP
    if (i + BATCH_SIZE < recipients.length) {
      await sleep(BATCH_DELAY_MS);
    }
  }

  console.log(
    `[mail bulk ${label}] ${result.sent} envoyés, ${result.failed} échecs sur ${recipients.length}`
  );
  if (result.errors.length > 0) {
    console.warn(`[mail bulk ${label}] Erreurs :`, result.errors.slice(0, 5));
  }

  return result;
}

export async function notifyAllUsersNewArticle(
  recipients: Recipient[],
  data: ArticleNotificationData
): Promise<BulkResult> {
  return sendBulk(
    recipients,
    () => `📰 Nouvel article : ${data.title}`,
    (name) => articleTemplate(name, data),
    "article"
  );
}

export async function notifyAllUsersNewProject(
  recipients: Recipient[],
  data: ProjectNotificationData
): Promise<BulkResult> {
  return sendBulk(
    recipients,
    () => `💡 Nouveau projet : ${data.title}`,
    (name) => projectTemplate(name, data),
    "projet"
  );
}

// ─── Message de contact ──────────────────────────

export type ContactMessageData = {
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
};

export async function sendContactMessageEmail(data: ContactMessageData) {
  const subject = `📬 Nouveau message de contact : ${data.subject}`;

  await transporter.sendMail({
    from: FROM_ADDRESS,
    to: ADMIN_NOTIFICATION_EMAIL, // legransimba81@gmail.com
    replyTo: data.email, // ← permet de répondre directement à l'expéditeur
    subject,
    html: layout(`
      <h2 style="margin:0 0 8px;color:#0f172a;font-size:22px;">Nouveau message de contact</h2>
      <p style="margin:0 0 20px;color:#666;font-size:14px;">
        Un visiteur a envoyé un message via le formulaire de contact.
      </p>

      <div style="background:#f8fafc;border-left:4px solid #1e40af;padding:16px;border-radius:6px;margin-bottom:20px;">
        <p style="margin:0 0 6px;font-size:14px;">
          <strong>De :</strong> ${data.name}
        </p>
        <p style="margin:0 0 6px;font-size:14px;">
          <strong>Email :</strong>
          <a href="mailto:${data.email}" style="color:#1e40af;">${data.email}</a>
        </p>
        ${
          data.phone
            ? `<p style="margin:0 0 6px;font-size:14px;"><strong>Téléphone :</strong> ${data.phone}</p>`
            : ""
        }
        <p style="margin:0;font-size:14px;">
          <strong>Sujet :</strong> ${data.subject}
        </p>
      </div>

      <h3 style="margin:0 0 8px;color:#0f172a;font-size:16px;">Message :</h3>
      <div style="background:#ffffff;border:1px solid #e5e7eb;border-radius:6px;padding:16px;font-size:14px;line-height:1.6;color:#333;white-space:pre-wrap;">${data.message}</div>

      <p style="margin:20px 0 0;font-size:12px;color:#888;">
        Vous pouvez répondre directement à cet email pour contacter l'expéditeur.
      </p>
    `),
  });
}