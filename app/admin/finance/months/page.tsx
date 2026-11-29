import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { getActiveYearOrNull } from "@/lib/academic-year";
import { closeMonth, openNextMonth } from "../actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, AlertTriangle } from "lucide-react";

export default async function MonthsPage() {
  await requireRole(["FINANCE", "ADMIN", "SUPER_ADMIN"]);

  const activeYear = await getActiveYearOrNull();

  if (!activeYear) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Mois</h1>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              <p className="text-sm font-medium">
                Aucune année académique active. Lancez la migration :
              </p>
            </div>
            <code className="mt-2 block rounded bg-muted p-2 text-xs">
              npx tsx prisma/seed-academic-year.ts
            </code>
          </CardContent>
        </Card>
      </div>
    );
  }

  const months = await prisma.month.findMany({
    where: { academicYearId: activeYear.id },
    orderBy: [{ year: "desc" }, { month: "desc" }],
    include: { _count: { select: { contributions: true } } },
  });

  const openMonth = months.find((m) => m.status === "OPEN");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Mois</h1>
          <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" />
            Année académique : <strong>{activeYear.label}</strong>
          </p>
        </div>
        {!openMonth && (
          <form action={openNextMonth}>
            <Button type="submit">Ouvrir un nouveau mois</Button>
          </form>
        )}
      </div>

      {openMonth && (
        <Card>
          <CardHeader>
            <CardTitle>Mois en cours : {openMonth.label}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Toutes les contributions créées seront rattachées à ce mois.
            </p>
            <form action={closeMonth.bind(null, openMonth.id)}>
              <Button type="submit" variant="destructive">
                Clôturer le mois
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="rounded-lg border divide-y">
        {months.length === 0 && (
          <p className="p-4 text-sm text-muted-foreground">
            Aucun mois dans cette année académique. Ouvrez-en un pour
            commencer.
          </p>
        )}
        {months.map((m) => (
          <div key={m.id} className="flex items-center justify-between p-4">
            <div>
              <p className="font-medium">{m.label}</p>
              <p className="text-xs text-muted-foreground">
                {m._count.contributions} contribution(s) ·{" "}
                {m.closedAt
                  ? `clôturé le ${m.closedAt.toLocaleDateString("fr-FR")}`
                  : "ouvert"}
              </p>
            </div>
            <Badge variant={m.status === "OPEN" ? "default" : "secondary"}>
              {m.status === "OPEN" ? "Ouvert" : "Clôturé"}
            </Badge>
          </div>
        ))}
      </div>
    </div>
  );
}