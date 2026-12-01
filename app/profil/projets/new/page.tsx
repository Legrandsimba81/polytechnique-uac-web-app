import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { ProjectForm } from "../project-form";
import { createProject } from "../actions";

export const metadata = { title: "Publier un projet" };
export const dynamic = "force-dynamic";

export default async function NewProjectPage() {
  const session = await auth();
  const role = (session?.user as any)?.role;

  if (!session) {
    redirect("/login?callbackUrl=/profil/projets/new");
  }
  if (!["STUDENT", "ADMIN", "SUPER_ADMIN"].includes(role)) {
    redirect("/profil");
  }

  return (
    <div className="container py-12 space-y-6">
      <h1 className="text-2xl font-bold">Publier un projet</h1>
      <ProjectForm action={createProject} />
    </div>
  );
}