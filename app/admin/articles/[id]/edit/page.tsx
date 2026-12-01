import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { ArticleForm } from "../../article-form";
import { updateArticle } from "../../actions";
import { DeleteArticleButton } from "../../delete-button";

export const metadata = { title: "Modifier l'article" };
export const dynamic = "force-dynamic";

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole(["ADMIN", "SUPER_ADMIN"]);
  const { id } = await params;

  const [article, categories] = await Promise.all([
    prisma.article.findUnique({
      where: { id },
      include: {
        category: true,
        secondaryImages: { orderBy: { order: "asc" } },
      },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (!article) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Modifier : {article.title}</h1>
        <DeleteArticleButton id={article.id} title={article.title} />
      </div>

      <ArticleForm
        categories={categories}
        action={updateArticle}
        isEdit
        initial={{
          id: article.id,
          title: article.title,
          slug: article.slug,
          excerpt: article.excerpt,
          content: article.content,
          coverImage: article.coverImage,
          categoryId: article.categoryId,
          status: article.status as any,
          images: article.secondaryImages.map((i) => ({
            id: i.id,
            url: i.url,
            caption: i.caption,
          })),
        }}
      />
    </div>
  );
}