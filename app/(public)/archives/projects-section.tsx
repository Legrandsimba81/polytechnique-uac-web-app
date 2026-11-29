import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DEPARTMENT_LABEL,
  DEPARTMENT_COLOR,
  PROJECT_TYPE_LABEL,
} from "@/lib/innovations";
import { Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

export async function ProjectsSection() {
  const projects = await prisma.project.findMany({
    where: { status: "ARCHIVED" },
    orderBy: { publishedAt: "desc" },
    include: {
      author: { select: { name: true } },
    },
  });

  if (projects.length === 0) {
    return (
      <div className="rounded-xl border p-12 text-center space-y-2">
        <Lightbulb className="h-8 w-8 mx-auto text-muted-foreground" />
        <p className="text-lg font-medium">Aucun projet archivé</p>
        <p className="text-sm text-muted-foreground">
          Les projets archivés apparaîtront ici.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((p) => (
        <Link
          key={p.id}
          href={`/archives/projets/${p.slug}`}
          className="group rounded-xl border bg-card overflow-hidden hover:shadow-lg transition"
        >
          {p.coverImage ? (
            <img
              src={p.coverImage}
              alt={p.title}
              className="h-40 w-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div
              className={cn(
                "h-40 w-full flex items-center justify-center text-5xl font-bold",
                DEPARTMENT_COLOR[p.department]
              )}
            >
              {p.title[0]}
            </div>
          )}
          <CardHeader>
            <div className="flex flex-wrap gap-1">
              <span
                className={cn(
                  "rounded-full border px-2 py-0.5 text-xs font-medium",
                  DEPARTMENT_COLOR[p.department]
                )}
              >
                {DEPARTMENT_LABEL[p.department]}
              </span>
              <Badge variant="secondary" className="text-xs">
                {PROJECT_TYPE_LABEL[p.department]?.[p.projectType] ??
                  p.projectType}
              </Badge>
            </div>
            <CardTitle className="text-base line-clamp-2 group-hover:text-primary transition-colors">
              {p.title}
            </CardTitle>
            <CardDescription className="line-clamp-2">
              {p.excerpt}
            </CardDescription>
            <p className="text-xs text-muted-foreground mt-2">
              {p.author.name ?? "Étudiant"} ·{" "}
              {p.publishedAt.toLocaleDateString("fr-FR")}
            </p>
          </CardHeader>
        </Link>
      ))}
    </div>
  );
}