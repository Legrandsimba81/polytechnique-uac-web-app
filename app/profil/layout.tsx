import { NavBar } from "@/components/layout/nav-bar";
import { SiteFooter } from "@/components/layout/site-footer";
import { isAiEnabled } from "@/lib/ai/guard";
import { SiteAgentButton } from "@/components/site-agent/site-agent-button";

export default function ProfilLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <NavBar />
      <main className="flex-1">{children}</main>
      <SiteAgentButton aiEnabled={isAiEnabled()} />
      <SiteFooter />
    </div>
  );
}