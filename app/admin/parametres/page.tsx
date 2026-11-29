import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { SettingsTabs } from "./settings-tabs";
import { GeneralSection } from "./sections/general-section";
import { ContactSection } from "./sections/contact-section";
import { SocialSection } from "./sections/social-section";
import { NotificationsSection } from "./sections/notifications-section";
import { PagesSection } from "./sections/pages-section";
import { CategoriesSection } from "./sections/categories-section";
import { SystemSection } from "./sections/system-section";

export const metadata = { title: "Paramètres" };
export const dynamic = "force-dynamic";

const VALID_TABS = ["general", "contact", "social", "pages", "categories", "notifications", "system"] as const;
type Tab = (typeof VALID_TABS)[number];

export default async function ParametresPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await auth();
  const role = (session?.user as any)?.role;
  if (role !== "SUPER_ADMIN") redirect("/admin");

  const { tab } = await searchParams;
  const current: Tab = VALID_TABS.includes(tab as Tab)
    ? (tab as Tab)
    : "general";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Paramètres</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configuration globale de la plateforme
        </p>
      </div>

      <SettingsTabs />

      <div>
        {current === "general" && <GeneralSection />}
        {current === "contact" && <ContactSection />}
        {current === "social" && <SocialSection />}
        {current === "notifications" && <NotificationsSection />}
        {current === "pages" && <PagesSection />}
        {current === "categories" && <CategoriesSection />}
        {current === "system" && <SystemSection />}
      </div>
    </div>
  );
}