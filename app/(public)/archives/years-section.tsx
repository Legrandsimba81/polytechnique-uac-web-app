import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight, Calendar, Wallet, TrendingDown, PiggyBank } from "lucide-react";

export async function YearsSection() {
  const years = await prisma.academicYear.findMany({
    where: { status: "CLOSED" },
    orderBy: { label: "desc" },
    include: {
      months: {
        include: {
          contributions: {
            include: { attributions: true },
          },
        },
      },
      expenses: true,
      _count: { select: { months: true, expenses: true } },
    },
  });

  if (years.length === 0) {
    return (
      <div className="rounded-xl border p-12 text-center space-y-2">
        <Calendar className="h-8 w-8 mx-auto text-muted-foreground" />
        <p className="text-lg font-medium">Aucune année académique archivée</p>
        <p className="text-sm text-muted-foreground">
          Les années académiques apparaîtront ici une fois clôturées.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {years.map((y) => {
        const attributions = y.months.flatMap((m) =>
          m.contributions.flatMap((c) => c.attributions)
        );
        const collected = attributions.reduce(
          (s, a) => s + Number(a.paidAmount),
          0
        );
        const expenses = y.expenses.reduce(
          (s, e) => s + Number(e.amount),
          0
        );
        const caisse = collected - expenses;

        return (
          <Card key={y.id} className="flex flex-col">
            <CardHeader>
              <CardTitle className="text-lg flex items-center justify-between">
                <span>{y.label}</span>
                <Badge variant="secondary">Clôturée</Badge>
              </CardTitle>
              {y.closedAt && (
                <p className="text-xs text-muted-foreground">
                  Clôturée le{" "}
                  {y.closedAt.toLocaleDateString("fr-FR", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              )}
            </CardHeader>
            <CardContent className="flex-1 flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-md bg-muted/50 p-2">
                  <p className="text-muted-foreground flex items-center gap-1">
                    <Wallet className="h-3 w-3" /> Collecté
                  </p>
                  <p className="font-bold text-sm">
                    {collected.toLocaleString("fr-FR")}
                  </p>
                </div>
                <div className="rounded-md bg-muted/50 p-2">
                  <p className="text-muted-foreground flex items-center gap-1">
                    <TrendingDown className="h-3 w-3" /> Dépenses
                  </p>
                  <p className="font-bold text-sm">
                    {expenses.toLocaleString("fr-FR")}
                  </p>
                </div>
                <div className="rounded-md bg-muted/50 p-2">
                  <p className="text-muted-foreground flex items-center gap-1">
                    <PiggyBank className="h-3 w-3" /> Caisse finale
                  </p>
                  <p
                    className={`font-bold text-sm ${
                      caisse >= 0 ? "text-emerald-600" : "text-destructive"
                    }`}
                  >
                    {caisse.toLocaleString("fr-FR")}
                  </p>
                </div>
                <div className="rounded-md bg-muted/50 p-2">
                  <p className="text-muted-foreground">Activité</p>
                  <p className="font-bold text-sm">
                    {y._count.months} mois · {y._count.expenses} dép.
                  </p>
                </div>
              </div>

              <Button asChild size="sm" className="mt-auto w-full">
                <Link href={`/archives/annees/${y.id}`}>
                  Voir le détail
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}