import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Wallet, TrendingDown, PiggyBank, Users } from "lucide-react";

export default async function ArchiveDetailPage({
  params,
}: {
  params: Promise<{ yearId: string }>;
}) {
  await requireRole(["FINANCE", "ADMIN", "SUPER_ADMIN"]);
  const { yearId } = await params;

  const year = await prisma.academicYear.findUnique({
    where: { id: yearId },
    include: {
      months: {
        orderBy: [{ year: "asc" }, { month: "asc" }],
        include: {
          contributions: {
            include: {
              attributions: true,
            },
          },
        },
      },
      expenses: {
        orderBy: { date: "desc" },
      },
    },
  });

  if (!year) notFound();

  const allAttributions = year.months.flatMap((m) =>
    m.contributions.flatMap((c) => c.attributions)
  );
  const totalCollected = allAttributions.reduce(
    (s, a) => s + Number(a.paidAmount),
    0
  );
  const totalExpected = allAttributions.reduce((s, a) => s + Number(a.amount), 0);
  const totalExpenses = year.expenses.reduce(
    (s, e) => s + Number(e.amount),
    0
  );
  const caisse = totalCollected - totalExpenses;
  const studentCount = await prisma.student.count();

  const stats = [
    { label: "Étudiants", value: studentCount, icon: Users },
    { label: "Collecté", value: totalCollected, icon: Wallet },
    { label: "Dépenses", value: totalExpenses, icon: TrendingDown },
    { label: "Caisse finale", value: caisse, icon: PiggyBank },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Button asChild variant="ghost" size="sm" className="mb-2">
            <Link href="/admin/finance/archives">
              <ArrowLeft className="h-3.5 w-3.5 mr-1" />
              Retour aux archives
            </Link>
          </Button>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            Année {year.label}
            <Badge variant={year.status === "ACTIVE" ? "default" : "secondary"}>
              {year.status === "ACTIVE" ? "Active" : "Clôturée"}
            </Badge>
          </h1>
          {year.closedAt && (
            <p className="text-sm text-muted-foreground mt-1">
              Clôturée le {year.closedAt.toLocaleDateString("fr-FR", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
            </p>
          )}
        </div>
      </div>

      <div className="rounded-xl border bg-primary/5 p-3 text-sm">
        Vue en lecture seule — les données de cette année ne peuvent plus être modifiées.
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {s.label}
                </CardTitle>
                <Icon className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  {s.value.toLocaleString("fr-FR")}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Mois */}
      <Card>
        <CardHeader>
          <CardTitle>Mois ({year.months.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border divide-y">
            {year.months.length === 0 && (
              <p className="p-3 text-sm text-muted-foreground">Aucun mois.</p>
            )}
            {year.months.map((m) => {
              const attributions = m.contributions.flatMap((c) => c.attributions);
              const paid = attributions.reduce(
                (s, a) => s + Number(a.paidAmount),
                0
              );
              const due = attributions.reduce((s, a) => s + Number(a.amount), 0);

              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between p-3"
                >
                  <div>
                    <p className="font-medium text-sm">{m.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {m.contributions.length} contribution(s)
                    </p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="font-medium">
                      {paid.toLocaleString("fr-FR")} /{" "}
                      {due.toLocaleString("fr-FR")}
                    </p>
                    <Badge variant="secondary" className="text-xs">
                      {m.status === "OPEN" ? "Ouvert" : "Clôturé"}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Dépenses */}
      <Card>
        <CardHeader>
          <CardTitle>Dépenses ({year.expenses.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border divide-y max-h-96 overflow-auto">
            {year.expenses.length === 0 && (
              <p className="p-3 text-sm text-muted-foreground">
                Aucune dépense.
              </p>
            )}
            {year.expenses.map((e) => (
              <div key={e.id} className="flex items-center justify-between p-3">
                <div>
                  <p className="font-medium text-sm">{e.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(e.date).toLocaleDateString("fr-FR")}
                    {e.description && ` · ${e.description}`}
                  </p>
                </div>
                <p className="text-sm font-semibold text-destructive">
                  −{Number(e.amount).toLocaleString("fr-FR")}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}