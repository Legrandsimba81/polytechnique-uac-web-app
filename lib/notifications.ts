import { prisma } from "@/lib/prisma";
import {
  notifyAllUsersNewArticle,
  notifyAllUsersNewProject,
  type ArticleNotificationData,
  type ProjectNotificationData,
} from "@/lib/mail";

const NOTIFICATIONS_ENABLED = process.env.NOTIFY_BULK_EMAILS === "true";

/**
 * Récupère tous les destinataires actifs avec un email vérifié
 * et n'ayant pas désactivé les notifications (à ajouter plus tard).
 */
async function getRecipients(excludeUserId?: string) {
  return prisma.user.findMany({
    where: {
      isActive: true,
      email: { not: null },
      emailVerified: { not: null },
      ...(excludeUserId ? { id: { not: excludeUserId } } : {}),
    },
    select: { email: true, name: true },
  });
}

export async function notifyUsersAboutArticle(
  data: ArticleNotificationData,
  excludeUserId?: string
) {
  if (!NOTIFICATIONS_ENABLED) {
    console.log("[notifications] Désactivées (NOTIFY_BULK_EMAILS != true)");
    return;
  }

  const recipients = await getRecipients(excludeUserId);
  const filtered = recipients.filter(
    (r): r is { email: string; name: string | null } => r.email !== null
  );
  if (filtered.length === 0) return;

  await notifyAllUsersNewArticle(filtered, data);
}

export async function notifyUsersAboutProject(
  data: ProjectNotificationData,
  excludeUserId?: string
) {
  if (!NOTIFICATIONS_ENABLED) {
    console.log("[notifications] Désactivées (NOTIFY_BULK_EMAILS != true)");
    return;
  }

  const recipients = await getRecipients(excludeUserId);
  const filtered = recipients.filter(
    (r): r is { email: string; name: string | null } => r.email !== null
  );
  if (filtered.length === 0) return;

  await notifyAllUsersNewProject(filtered, data);
}