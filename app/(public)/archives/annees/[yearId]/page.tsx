import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ArrowLeft,
  Wallet,
  TrendingDown,
  PiggyBank,
  Calendar,
} from "lucide-react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ yearId: string }>;
}): Promise<Metadata> {
  const { yearId } = await params;
  const year = await prisma.academicYear.findUnique({
    where: { id: yearId },
    select: { label: true },
  });
  return {
    title: year ? `Année ${year.label} — Archives` : "Année introuvable",
  };
}

export default async function ArchiveYearPublicPage({
  params,
}: {
  params: Promise<{ yearId: string }>;
}) {
  const { yearId } = await params;

  const year = await prisma.academicYear.findUnique({
    where: { id: yearId },
    include: {
      months: {
        orderBy: [{ year: "asc" }, { month: "asc" }],
        include: {
          contributions: {
            include: { attributions: true },
          },
        },
      },
      expenses: {
        orderBy: { date: "desc" },
      },
    },
  });

  if (!year) notFound();
  // Page publique : seule une année clôturée est consultable
  if (year.status !== "CLOSED") notFound();

  const allAttributions = year.months.flatMap((m) =>
    m.contributions.flatMap((c) => c.attributions)
  );
  const totalCollected = allAttributions.reduce(
    (s, a) => s + Number(a.paidAmount),
    0
  );
  const totalDue = allAttributions.reduce((s, a) => s + Number(a.amount), 0);
  const totalExpenses = year.expenses.reduce(
    (s, e) => s + Number(e.amount),
    0
  );
  const caisse = totalCollected - totalExpenses;

  const stats = [
    { label: "Collecté", value: totalCollected, icon: Wallet },
    { label: "Dû total", value: totalDue, icon: Calendar },
    { label: "Dépenses", value: totalExpenses, icon: TrendingDown },
    { label: "Caisse finale", value: caisse, icon: PiggyBank },
  ];

  return (
    <div className="container py-12 space-y-8">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-3">
          <Link href="/archives?section=annees">
            <ArrowLeft className="h-3.5 w-3.5 mr-1" />
            Retour aux archives
          </Link>
        </Button>
        <h1 className="text-3xl font-bold flex items-center gap-2 flex-wrap">
          Année académique {year.label}
          <Badge variant="secondary">Clôturée</Badge>
        </h1>
        {year.closedAt && (
          <p className="text-sm text-muted-foreground mt-1">
            Clôturée le{" "}
            {year.closedAt.toLocaleDateString("fr-FR", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </p>
        )}
      </div>

      <div className="rounded-xl border bg-muted/30 p-3 text-sm">
        Vue en lecture seule — ces données sont conservées à titre
        historique.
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
              <p className="p-3 text-sm text-muted-foreground">
                Aucun mois.
              </p>
            )}
            {year.months.map((m) => {
              const attributions = m.contributions.flatMap(
                (c) => c.attributions
              );
              const paid = attributions.reduce(
                (s, a) => s + Number(a.paidAmount),
                0
              );
              const due = attributions.reduce(
                (s, a) => s + Number(a.amount),
                0
              );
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
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Contributions */}
      <Card>
        <CardHeader>
          <CardTitle>
            Contributions (
            {year.months.reduce((s, m) => s + m.contributions.length, 0)})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border divide-y">
            {year.months.flatMap((m) =>
              m.contributions.map((c) => {
                const attributions = c.attributions;
                const paid = attributions.reduce(
                  (s, a) => s + Number(a.paidAmount),
                  0
                );
                const due = attributions.reduce(
                  (s, a) => s + Number(a.amount),
                  0
                );
                const count = attributions.length;
                const paidCount = attributions.filter(
                  (a) => a.status === "PAID"
                ).length;
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-3"
                  >
                    <div>
                      <p className="font-medium text-sm">{c.label}</p>
                      <p className="text-xs text-muted-foreground">
                        {m.label} · {count} étudiant(s) ·{" "}
                        {paidCount}/{count} payés
                      </p>
                    </div>
                    <p className="text-xs font-medium">
                      {paid.toLocaleString("fr-FR")} /{" "}
                      {due.toLocaleString("fr-FR")}
                    </p>
                  </div>
                );
              })
            )}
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
              <div
                key={e.id}
                className="flex items-center justify-between p-3 gap-3"
              >
                <div className="min-w-0">
                  <p className="font-medium text-sm truncate">{e.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(e.date).toLocaleDateString("fr-FR")}
                  </p>
                  {e.description && (
                    <p className="text-xs text-muted-foreground line-clamp-1">
                      {e.description}
                    </p>
                  )}
                </div>
                <p className="text-sm font-semibold text-destructive shrink-0">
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