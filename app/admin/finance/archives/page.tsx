import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Archive, ArrowRight } from "lucide-react";

export default async function ArchivesPage() {
  await requireRole(["FINANCE", "ADMIN", "SUPER_ADMIN"]);

  const years = await prisma.academicYear.findMany({
    orderBy: { label: "desc" },
    include: {
      _count: { select: { months: true, expenses: true } },
      months: {
        include: {
          contributions: {
            include: { attributions: true },
          },
        },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Archive className="h-6 w-6" />
            Archives
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Historique des années académiques clôturées
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/admin/finance">Retour</Link>
        </Button>
      </div>

      {years.length === 0 && (
        <p className="text-sm text-muted-foreground">Aucune année académique.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {years.map((y) => {
          const contributions = y.months.flatMap((m) => m.contributions);
          const attributions = contributions.flatMap((c) => c.attributions);
          const collected = attributions.reduce(
            (s, a) => s + Number(a.paidAmount),
            0
          );
          const expected = attributions.reduce(
            (s, a) => s + Number(a.amount),
            0
          );
          const isActive = y.status === "ACTIVE";

          return (
            <Card key={y.id} className={isActive ? "border-primary/50" : ""}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-lg">{y.label}</CardTitle>
                <Badge variant={isActive ? "default" : "secondary"}>
                  {isActive ? "Active" : "Clôturée"}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-md bg-muted/50 p-2">
                    <p className="text-muted-foreground">Collecté</p>
                    <p className="font-bold">{collected.toLocaleString("fr-FR")}</p>
                  </div>
                  <div className="rounded-md bg-muted/50 p-2">
                    <p className="text-muted-foreground">Attendu</p>
                    <p className="font-bold">{expected.toLocaleString("fr-FR")}</p>
                  </div>
                  <div className="rounded-md bg-muted/50 p-2">
                    <p className="text-muted-foreground">Mois</p>
                    <p className="font-bold">{y._count.months}</p>
                  </div>
                  <div className="rounded-md bg-muted/50 p-2">
                    <p className="text-muted-foreground">Dépenses</p>
                    <p className="font-bold">{y._count.expenses}</p>
                  </div>
                </div>
                {y.closedAt && (
                  <p className="text-xs text-muted-foreground">
                    Clôturée le {y.closedAt.toLocaleDateString("fr-FR")}
                  </p>
                )}
                <Button asChild size="sm" className="w-full">
                  <Link href={`/admin/finance/archives/${y.id}`}>
                    Consulter
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}