import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth-guard";          // ← ajout
import { getActiveYearOrNull } from "@/lib/academic-year";
import { FinanceCharts } from "./finance-charts";
import { StudentsList } from "./students-list";
import { Filter, Archive, AlertTriangle, Calendar } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "Finance",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function FinancePage({
  searchParams,
}: {
  searchParams: Promise<{ monthId?: string; promotionId?: string }>;
}) {
  // 🔒 Accès réservé aux étudiants et admins
  await requireRole(["STUDENT", "FINANCE", "ADMIN", "SUPER_ADMIN"]);

  const { monthId, promotionId } = await searchParams;

  const activeYear = await getActiveYearOrNull();

  // Aucune année active → message clair
  if (!activeYear) {
    return (
      <div className="container py-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold">Finance</h1>
          <Link
            href="/archives?section=annees"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-input bg-background px-3.5 text-sm font-medium shadow-2xs transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <Archive className="h-4 w-4" />
            <span>Archives</span>
          </Link>
        </div>
        <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-4">
          <div className="flex items-center gap-2 text-orange-700 dark:text-orange-400">
            <AlertTriangle className="h-5 w-5" />
            <p className="text-sm font-medium">
              Aucune année académique active pour le moment.
            </p>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Les données financières de l'année en cours apparaîtront dès
            l'ouverture de la nouvelle année académique.
          </p>
        </div>
      </div>
    );
  }

  // ── Mois UNIQUEMENT de l'année active
  const months = await prisma.month.findMany({
    where: { academicYearId: activeYear.id },
    orderBy: [{ year: "asc" }, { month: "asc" }],
    include: {
      contributions: {
        include: { attributions: true },
      },
    },
  });

  if (months.length === 0) {
    return (
      <div className="container py-12 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <h1 className="text-3xl font-bold tracking-tight">Finance</h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <Calendar className="h-3 w-3" />
                {activeYear.label}
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Aucun mois ouvert pour cette année académique.
            </p>
          </div>
          <Link
            href="/archives?section=annees"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-input bg-background px-3.5 text-sm font-medium shadow-2xs transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <Archive className="h-4 w-4" />
            <span>Archives</span>
          </Link>
        </div>
        <div className="rounded-xl border p-12 text-center space-y-2">
          <p className="text-lg font-medium">Aucune donnée disponible</p>
          <p className="text-sm text-muted-foreground">
            Les mois et contributions de l'année {activeYear.label} n'ont pas
            encore été créés.
          </p>
        </div>
      </div>
    );
  }

  // ── Mois sélectionné (parmi ceux de l'année active)
  const selected =
    months.find((m) => m.id === monthId) ??
    months.find((m) => m.status === "OPEN") ??
    months[months.length - 1];

  // ── Chart : évolution par mois (année active)
  const monthStats = months.map((m) => {
    const all = m.contributions.flatMap((c) => c.attributions);
    const due = all.reduce((s, a) => s + Number(a.amount), 0);
    const paid = all.reduce((s, a) => s + Number(a.paidAmount), 0);
    const debt = all.reduce((s, a) => s + Number(a.carriedDebt), 0);
    return { id: m.id, label: m.label, due, paid, debt, count: all.length };
  });

  // ── KPIs du mois sélectionné
  const selectedAttributions = selected.contributions.flatMap(
    (c) => c.attributions
  );
  const totalDue = selectedAttributions.reduce(
    (s, a) => s + Number(a.amount),
    0
  );
  const totalPaid = selectedAttributions.reduce(
    (s, a) => s + Number(a.paidAmount),
    0
  );

  // ── Vue globale ANNÉE ACTIVE + dépenses
  const [globalCollected, expensesSum, expenseList] = await Promise.all([
    prisma.studentContribution.aggregate({
      _sum: { paidAmount: true, amount: true },
      where: {
        contribution: { month: { academicYearId: activeYear.id } },
      },
    }),
    prisma.expense.aggregate({
      _sum: { amount: true },
      where: { academicYearId: activeYear.id },
    }),
    prisma.expense.findMany({
      where: { academicYearId: activeYear.id },
      orderBy: { date: "desc" },
      take: 20,
    }),
  ]);

  const totalAllCollected = Number(globalCollected._sum.paidAmount ?? 0);
  const totalAllExpected = Number(globalCollected._sum.amount ?? 0);
  const totalExpenses = Number(expensesSum._sum.amount ?? 0);
  const resteTotal = totalAllExpected - totalAllCollected;
  const caisse = totalAllCollected - totalExpenses;

  // ── Promotions + étudiants + contributions du mois
  const promotions = await prisma.promotion.findMany({
    orderBy: { academicYear: "desc" },
    include: {
      departments: {
        orderBy: { name: "asc" },
        include: {
          students: {
            orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
            include: {
              contributions: {
                where: { contribution: { monthId: selected.id } },
              },
            },
          },
        },
      },
    },
  });

  // ── Stats par promotion
  const promotionStats = promotions.map((p) => {
    const allStudents = p.departments.flatMap((d) => d.students);
    const total = allStudents.length;
    const contributed = allStudents.filter(
      (s) =>
        s.contributions.reduce((sum, c) => sum + Number(c.paidAmount), 0) > 0
    ).length;
    const expected = allStudents.reduce(
      (sum, s) =>
        sum + s.contributions.reduce((acc, c) => acc + Number(c.amount), 0),
      0
    );
    const collected = allStudents.reduce(
      (sum, s) =>
        sum + s.contributions.reduce((acc, c) => acc + Number(c.paidAmount), 0),
      0
    );
    return {
      id: p.id,
      name: p.name,
      academicYear: p.academicYear,
      total,
      contributed,
      expected,
      collected,
    };
  });

  // ── Promotion affichée pour la liste étudiants
  const currentPromotion =
    promotions.find((p) => p.id === promotionId) ?? promotions[0];

  const allStudents = currentPromotion
    ? currentPromotion.departments.flatMap((d) =>
        d.students.map((s) => {
          const due = s.contributions.reduce(
            (sum, c) => sum + Number(c.amount),
            0
          );
          const paid = s.contributions.reduce(
            (sum, c) => sum + Number(c.paidAmount),
            0
          );
          const status: "PENDING" | "PARTIAL" | "PAID" | "NA" =
            due === 0
              ? "NA"
              : paid <= 0
              ? "PENDING"
              : paid >= due
              ? "PAID"
              : "PARTIAL";
          return {
            id: s.id,
            lastName: s.lastName,
            middleName: s.middleName,
            firstName: s.firstName,
            department: d.name,
            due,
            paid,
            status,
          };
        })
      )
    : [];

  const departmentNames = currentPromotion
    ? currentPromotion.departments.map((d) => d.name)
    : [];

  return (
    <div className="container py-12 space-y-8">
      {/* Header avec badge année active */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-bold tracking-tight">Finance</h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <Calendar className="h-3 w-3" />
              {activeYear.label}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Gestion des contributions étudiantes, transparence budgétaire et
            suivi mensuel par promotion.
          </p>
        </div>

        <Link
          href="/archives?section=annees"
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-input bg-background px-3.5 text-sm font-medium shadow-2xs transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          <Archive className="h-4 w-4" />
          <span>Archives</span>
        </Link>
      </div>

      {/* Sélecteur de mois */}
      <form
        method="GET"
        className="flex w-fit max-w-full flex-wrap items-center gap-2 rounded-lg border bg-card p-1.5 shadow-xs"
      >
        {currentPromotion?.id && (
          <input type="hidden" name="promotionId" value={currentPromotion.id} />
        )}

        <label
          htmlFor="monthId"
          className="pl-2 text-sm font-medium text-muted-foreground"
        >
          Mois :
        </label>

        <select
          id="monthId"
          name="monthId"
          defaultValue={selected.id}
          className="h-9 rounded-md border border-input bg-background px-3 py-1.5 text-sm font-medium shadow-2xs transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          {months.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label} {m.status === "OPEN" ? "· (ouvert)" : "· (clôturé)"}
            </option>
          ))}
        </select>

        <button
          type="submit"
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground shadow-2xs transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer"
        >
          <Filter className="h-4 w-4" />
          <span>Afficher</span>
        </button>
      </form>

      {/* Stats par promotion */}
      <section className="space-y-4">
        <h2 className="text-xl font-semibold">
          Statistiques par promotion — {selected.label}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {promotionStats.map((p) => {
            const percent =
              p.total > 0 ? Math.round((p.contributed / p.total) * 100) : 0;
            const moneyPercent =
              p.expected > 0 ? Math.round((p.collected / p.expected) * 100) : 0;
            return (
              <div key={p.id} className="rounded-xl border bg-card p-5 space-y-3">
                <div>
                  <p className="font-semibold">{p.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.academicYear}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-muted-foreground text-xs">Étudiants</p>
                    <p className="text-xl font-bold">{p.total}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground text-xs">
                      Ont contribué
                    </p>
                    <p className="text-xl font-bold text-primary">
                      {p.contributed}
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Participation</span>
                    <span className="font-medium">
                      {p.contributed}/{p.total} · {percent}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Collecte</span>
                    <span className="font-medium">
                      {p.collected.toLocaleString("fr-FR")} /{" "}
                      {p.expected.toLocaleString("fr-FR")} · {moneyPercent}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-emerald-500 transition-all"
                      style={{ width: `${moneyPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filtre promotion + liste étudiants */}
      <section className="space-y-4 pt-8 border-t">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Étudiants</h2>
            <p className="text-sm text-muted-foreground">
              Statuts de paiement pour {selected.label}
            </p>
          </div>

          <form
            method="GET"
            className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-1.5 shadow-xs"
          >
            <input type="hidden" name="monthId" value={selected.id} />

            <label
              htmlFor="promotionId"
              className="pl-2 text-sm font-medium text-muted-foreground"
            >
              Promotion :
            </label>

            <select
              id="promotionId"
              name="promotionId"
              defaultValue={currentPromotion?.id}
              className="h-9 rounded-md border border-input bg-background px-3 py-1.5 text-sm font-medium shadow-2xs transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {promotions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.academicYear}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground shadow-2xs transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer"
            >
              <Filter className="h-4 w-4" />
              <span>Afficher</span>
            </button>
          </form>
        </div>

        {currentPromotion && (
          <StudentsList
            students={allStudents}
            departments={departmentNames}
            promotionName={`${currentPromotion.name} — ${currentPromotion.academicYear}`}
          />
        )}
      </section>

      {/* KPIs du mois */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-6">
          <p className="text-sm text-muted-foreground">
            Total dû ({selected.label})
          </p>
          <p className="text-3xl font-bold">
            {totalDue.toLocaleString("fr-FR")}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-6">
          <p className="text-sm text-muted-foreground">Total payé</p>
          <p className="text-3xl font-bold text-primary">
            {totalPaid.toLocaleString("fr-FR")}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-6">
          <p className="text-sm text-muted-foreground">Taux</p>
          <p className="text-3xl font-bold">
            {totalDue > 0 ? Math.round((totalPaid / totalDue) * 100) : 0}%
          </p>
        </div>
      </div>

      <FinanceCharts monthStats={monthStats} selected={selected.label} />

      {/* Section caisse globale + dépenses (année active) */}
      <section className="space-y-6 pt-8 border-t">
        <div>
          <h2 className="text-2xl font-semibold">Gestion de la caisse</h2>
          <p className="text-sm text-muted-foreground">
            Vue d'ensemble des finances du comité pour l'année{" "}
            <strong>{activeYear.label}</strong>
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border bg-card p-6">
            <p className="text-sm text-muted-foreground">Total collecté</p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {totalAllCollected.toLocaleString("fr-FR")}
            </p>
          </div>
          <div className="rounded-xl border bg-card p-6">
            <p className="text-sm text-muted-foreground">Reste à payer</p>
            <p className="text-2xl font-bold text-orange-500">
              {resteTotal.toLocaleString("fr-FR")}
            </p>
          </div>
          <div className="rounded-xl border bg-card p-6">
            <p className="text-sm text-muted-foreground">Total dépenses</p>
            <p className="text-2xl font-bold text-destructive">
              {totalExpenses.toLocaleString("fr-FR")}
            </p>
          </div>
          <div className="rounded-xl border bg-card p-6">
            <p className="text-sm text-muted-foreground">Caisse disponible</p>
            <p
              className={`text-2xl font-bold ${
                caisse >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-destructive"
              }`}
            >
              {caisse.toLocaleString("fr-FR")}
            </p>
          </div>
        </div>

        {expenseList.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold mb-3">
              Dernières dépenses ({expenseList.length})
            </h3>
            <div className="rounded-lg border divide-y">
              {expenseList.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{e.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(e.date).toLocaleDateString("fr-FR", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                    {e.description && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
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
          </div>
        )}

        {expenseList.length === 0 && (
          <div className="rounded-lg border p-4 text-sm text-muted-foreground">
            Aucune dépense enregistrée pour cette année académique.
          </div>
        )}
      </section>
    </div>
  );
}