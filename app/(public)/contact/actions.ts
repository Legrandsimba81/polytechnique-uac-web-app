"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendContactMessageEmail } from "@/lib/mail";
import { getSettings } from "@/lib/settings";
import { after } from "next/server";

const contactSchema = z.object({
  name: z.string().min(2, "Le nom est requis.").max(100),
  email: z.string().email("Email invalide.").max(200),
  phone: z.string().max(30).optional().or(z.literal("")),
  subject: z.string().min(3, "Le sujet est requis.").max(200),
  message: z
    .string()
    .min(10, "Le message doit contenir au moins 10 caractères.")
    .max(5000),
});

export type ContactFormResult =
  | { ok: true }
  | { ok: false; error: string };

export async function submitContactMessage(
  formData: FormData
): Promise<ContactFormResult> {
  try {
    const parsed = contactSchema.parse({
      name: formData.get("name"),
      email: formData.get("email"),
      phone: (formData.get("phone") as string) || "",
      subject: formData.get("subject"),
      message: formData.get("message"),
    });

    // 1. Enregistrer en base (visible dans /admin/messages)
    const saved = await prisma.contactMessage.create({
      data: {
        name: parsed.name,
        email: parsed.email,
        phone: parsed.phone || null,
        subject: parsed.subject,
        message: parsed.message,
      },
    });

    // 2. Envoyer l'email en arrière-plan (ne bloque pas la réponse)
    after(async () => {
      try {
        await sendContactMessageEmail({
          name: parsed.name,
          email: parsed.email,
          phone: parsed.phone || null,
          subject: parsed.subject,
          message: parsed.message,
        });
        console.log(`[contact] Email envoyé pour message ${saved.id}`);
      } catch (err) {
        console.error("[contact] Échec d'envoi email:", err);
      }
    });

    // 3. Revalider l'admin (compteur messages non lus)
    revalidatePath("/admin/messages");
    revalidatePath("/admin");

    return { ok: true };
  } catch (err) {
    if (err instanceof z.ZodError) {
      // ✅ Zod 4 : `.issues` (l'alias `.errors` a été supprimé)
      return {
        ok: false,
        error: err.issues[0]?.message ?? "Données invalides.",
      };
    }
    console.error("[contact] Erreur:", err);
    return { ok: false, error: "Une erreur est survenue. Réessayez." };
  }
}