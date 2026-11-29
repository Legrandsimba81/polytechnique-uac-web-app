import { prisma } from "@/lib/prisma";
import { CategoriesManager } from "./categories-manager";
import { Tag } from "lucide-react";

export async function CategoriesSection() {
  const categories = await prisma.category.findMany({
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { articles: true } } },
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Tag className="h-5 w-5 text-primary" />
          Catégories d'articles
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Gérez les catégories utilisées pour classer les articles du blog.
        </p>
      </div>
      <CategoriesManager categories={categories} />
    </div>
  );
}