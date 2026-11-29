import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText } from "lucide-react";

export async function ArticlesSection() {
  const articles = await prisma.article.findMany({
    where: { status: "ARCHIVED" },
    orderBy: { publishedAt: "desc" },
    include: {
      category: true,
      author: { select: { name: true } },
    },
  });

  if (articles.length === 0) {
    return (
      <div className="rounded-xl border p-12 text-center space-y-2">
        <FileText className="h-8 w-8 mx-auto text-muted-foreground" />
        <p className="text-lg font-medium">Aucun article archivé</p>
        <p className="text-sm text-muted-foreground">
          Les articles archivés apparaîtront ici.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {articles.map((a) => (
        <Link
          key={a.id}
          href={`/archives/articles/${a.slug}`}
          className="group rounded-xl border bg-card overflow-hidden hover:shadow-lg transition"
        >
          {a.coverImage && (
            <img
              src={a.coverImage}
              alt={a.title}
              className="h-40 w-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          )}
          <CardHeader>
            {a.category && (
              <Badge variant="secondary" className="w-fit text-xs">
                {a.category.name}
              </Badge>
            )}
            <CardTitle className="text-base line-clamp-2 group-hover:text-primary transition-colors">
              {a.title}
            </CardTitle>
            <CardDescription className="line-clamp-2">
              {a.excerpt}
            </CardDescription>
            <p className="text-xs text-muted-foreground mt-2">
              {a.author?.name ?? "—"} ·{" "}
              {a.publishedAt?.toLocaleDateString("fr-FR")}
            </p>
          </CardHeader>
        </Link>
      ))}
    </div>
  );
}