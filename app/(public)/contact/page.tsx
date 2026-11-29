import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { ContactForm } from "./contact-form";
import { Mail, Phone, MapPin, Clock, Facebook, Instagram, Linkedin, Youtube, Twitter, MessageCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: "Contact",
    description: `Contactez le comité des étudiants de Polytechnique${
      s.contactCity ? ` — ${s.contactCity}` : ""
    }. Formulaire, email, téléphone et réseaux sociaux.`,
  };
}

export default async function ContactPage() {
  const s = await getSettings();

  const socialLinks = [
    { url: s.facebookUrl, label: "Facebook", icon: Facebook, color: "text-blue-600" },
    { url: s.instagramUrl, label: "Instagram", icon: Instagram, color: "text-pink-600" },
    { url: s.whatsappUrl, label: "WhatsApp", icon: MessageCircle, color: "text-emerald-600" },
    { url: s.twitterUrl, label: "X / Twitter", icon: Twitter, color: "text-sky-500" },
    { url: s.linkedinUrl, label: "LinkedIn", icon: Linkedin, color: "text-blue-700" },
    { url: s.youtubeUrl, label: "YouTube", icon: Youtube, color: "text-red-600" },
  ].filter((l) => l.url);

  return (
    <div className="container py-12 space-y-12">
      <div className="max-w-2xl">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Contact</h1>
        <p className="text-muted-foreground mt-2">
          Une question, une suggestion, un signalement ? Le comité des étudiants
          est à votre écoute.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Formulaire */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Envoyer un message</h2>
          <ContactForm />
        </div>

        {/* Coordonnées */}
        <aside className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold mb-4">Coordonnées</h2>
            <ul className="space-y-3 text-sm">
              {s.contactEmail && (
                <li className="flex items-start gap-3">
                  <Mail className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <a
                    href={`mailto:${s.contactEmail}`}
                    className="hover:text-primary transition break-all"
                  >
                    {s.contactEmail}
                  </a>
                </li>
              )}
              {s.contactPhone && (
                <li className="flex items-start gap-3">
                  <Phone className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <a
                    href={`tel:${s.contactPhone}`}
                    className="hover:text-primary transition"
                  >
                    {s.contactPhone}
                  </a>
                </li>
              )}
              {s.contactAddress && (
                <li className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    {s.contactAddress}
                    {s.contactCity && (
                      <>
                        <br />
                        <span className="text-muted-foreground">{s.contactCity}</span>
                      </>
                    )}
                  </span>
                </li>
              )}
              {s.contactHours && (
                <li className="flex items-start gap-3">
                  <Clock className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <span>{s.contactHours}</span>
                </li>
              )}
            </ul>

            {!s.contactEmail && !s.contactPhone && !s.contactAddress && (
              <p className="text-sm text-muted-foreground">
                Les coordonnées seront bientôt disponibles.
              </p>
            )}
          </div>

          {socialLinks.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-4">Réseaux sociaux</h2>
              <div className="flex flex-wrap gap-2">
                {socialLinks.map((link) => {
                  const Icon = link.icon;
                  return (
                    <a
                      key={link.label}
                      href={link.url!}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={link.label}
                      aria-label={link.label}
                      className="inline-flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm transition hover:border-primary/50 hover:bg-accent"
                    >
                      <Icon className={`h-4 w-4 ${link.color}`} />
                      <span className="hidden sm:inline">{link.label}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          <div className="rounded-xl border bg-muted/30 p-4 text-sm">
            <p className="font-medium mb-1">Réponse rapide ?</p>
            <p className="text-muted-foreground text-xs">
              Pour les urgences, privilégiez WhatsApp ou le téléphone. Les
              messages du formulaire sont traités sous 24-48h.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}