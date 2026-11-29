import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Server, Database, Users, FileText, FolderGit2, Calendar } from "lucide-react";

export async function SystemSection() {
  const s = await getSettings();

  const [
    usersCount,
    articlesCount,
    projectsCount,
    academicYears,
    currentYear,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.article.count(),
    prisma.project.count(),
    prisma.academicYear.count(),
    prisma.academicYear.findFirst({ where: { status: "ACTIVE" } }),
  ]);

  const stats = [
    { label: "Utilisateurs", value: usersCount, icon: Users },
    { label: "Articles", value: articlesCount, icon: FileText },
    { label: "Projets", value: projectsCount, icon: FolderGit2 },
    { label: "Années académiques", value: academicYears, icon: Calendar },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Server className="h-5 w-5 text-primary" />
            Informations système
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid gap-3 sm:grid-cols-2 text-sm">
            <div>
              <dt className="text-muted-foreground text-xs">Version de l'app</dt>
              <dd className="font-mono font-medium">0.1.0</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Environnement</dt>
              <dd className="font-mono font-medium">
                {process.env.NODE_ENV ?? "development"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Dernière mise à jour</dt>
              <dd className="font-medium">
                {s.updatedAt.toLocaleDateString("fr-FR", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Année académique active</dt>
              <dd>
                {currentYear ? (
                  <Badge variant="default">{currentYear.label}</Badge>
                ) : (
                  <Badge variant="secondary">Aucune</Badge>
                )}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5 text-primary" />
            Statistiques de la base de données
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((st) => {
              const Icon = st.icon;
              return (
                <div key={st.label} className="rounded-lg border p-4">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs text-muted-foreground">{st.label}</p>
                    <Icon className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <p className="text-2xl font-bold">{st.value}</p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}