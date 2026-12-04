import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ProjectForm } from "../../project-form";
import { updateProject } from "../../actions";

export const metadata = { title: "Modifier le projet" };
export const dynamic = "force-dynamic";

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  const user = session?.user as any;
  if (!user) redirect("/login");

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      images: { orderBy: { order: "asc" } },
      collaborators: {
        orderBy: { order: "asc" },
        include: {
          user: { select: { id: true, name: true, email: true, image: true } },
        },
      },
    },
  });
  if (!project) notFound();

  if (
    project.authorId !== user.id &&
    !["ADMIN", "SUPER_ADMIN"].includes(user.role)
  ) {
    redirect("/profil");
  }

  return (
    <div className="container py-12 space-y-6">
      <h1 className="text-2xl font-bold">Modifier : {project.title}</h1>
      <ProjectForm
        action={updateProject}
        isEdit
        initial={{
          id: project.id,
          title: project.title,
          excerpt: project.excerpt,
          content: project.content,
          coverImage: project.coverImage,
          department: project.department as any,
          projectType: project.projectType,
          tags: project.tags,
          metadata: project.metadata as any,
          links: project.links as any,
          images: project.images.map((i) => ({
            id: i.id,
            url: i.url,
            caption: i.caption,
          })),
          model3dUrl: project.model3dUrl,
          model3dPublicId: project.model3dPublicId,
          model3dFormat: project.model3dFormat,
          collaborators: project.collaborators.map((c) => ({
            userId: c.userId,
            name: c.user.name,
            email: c.user.email,
            image: c.user.image,
            roleLabel: c.roleLabel ?? "",
          })),
        }}
      />
    </div>
  );
}