import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminTopbar } from "@/components/admin/admin-topbar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const role = (session?.user as any)?.role;

  if (!session || !["ADMIN", "SUPER_ADMIN", "FINANCE"].includes(role)) {
    redirect("/login");
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      {/* Sidebar : fixe, hauteur viewport */}
      <AdminSidebar role={role} />

      {/* Colonne de droite : topbar sticky + contenu scrollable */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <AdminTopbar role={role} />

        <main className="flex-1 overflow-y-auto bg-background">
          <div className="p-6 md:p-10">
            <div className="container">{children}</div>
          </div>
        </main>
      </div>
    </div>
  );
}