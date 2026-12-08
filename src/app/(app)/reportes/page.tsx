import { PageHeader } from "@/components/AppShell";
import { AreaTrend } from "@/components/charts";
import { Card, EmptyState } from "@/components/ui";
import { negocioDe, requireJefe } from "@/lib/session";
import { formatDate, formatMoney, formatNumber } from "@/lib/money";
import { getReportData, type ReportRow } from "@/lib/queries";
import { RangePicker } from "./RangePicker";

export const dynamic = "force-dynamic";

function isoLocal(date: Date): string {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function RankTable({
  title,
  subtitle,
  rows,
  currency,
  unitsLabel,
}: {
  title: string;
  subtitle: string;
  rows: ReportRow[];
  currency: string;
  unitsLabel: string;
}) {
  const max = Math.max(...rows.map((row) => row.revenueCents), 1);
  return (
    <Card className="p-5">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      <p className="mb-4 text-xs text-slate-500">{subtitle}</p>
      {rows.length === 0 ? (
        <EmptyState
          icon="📊"
          title="Sin datos en el periodo"
          description="No se registraron ventas dentro del rango de fechas seleccionado."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-[11px] uppercase tracking-wider text-slate-500">
                <th className="pb-2 font-medium">Concepto</th>
                <th className="pb-2 text-right font-medium">{unitsLabel}</th>
                <th className="pb-2 text-right font-medium">Ingresos</th>
                <th className="pb-2 text-right font-medium">Ganancia</th>
                <th className="pb-2 text-right font-medium">Margen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map((row) => (
                <tr key={row.label} className="hover:bg-slate-50">
                  <td className="py-2.5">
                    <p className="capitalize text-slate-800">{row.label}</p>
                    <div className="mt-1 h-1 w-full max-w-[180px] overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400"
                        style={{ width: `${(row.revenueCents / max) * 100}%` }}
                      />
                    </div>
                  </td>
                  <td className="py-2.5 text-right text-slate-700">
                    {formatNumber(row.orders)}
                  </td>
                  <td className="py-2.5 text-right font-medium text-slate-900">
                    {formatMoney(row.revenueCents, currency)}
                  </td>
                  <td className="py-2.5 text-right text-emerald-600">
                    {formatMoney(row.profitCents, currency)}
                  </td>
                  <td className="py-2.5 text-right text-slate-500">
                    {row.revenueCents
                      ? `${((row.profitCents / row.revenueCents) * 100).toFixed(1)}%`
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const user = await requireJefe();
  // El almacén pertenece al negocio, no a quien lo está mirando.
  const negocioId = negocioDe(user);

  const params = await searchParams;
  const now = new Date();
  const defaultFrom = isoLocal(new Date(now.getFullYear(), now.getMonth(), 1));
  const defaultTo = isoLocal(now);
  const from = params.from ?? defaultFrom;
  const to = params.to ?? defaultTo;

  const fromDate = new Date(`${from}T00:00:00`);
  const toDate = new Date(`${to}T00:00:00`);
  toDate.setDate(toDate.getDate() + 1);

  const report = await getReportData(negocioId, fromDate, toDate);
  const currency = user.currency;

  const dailyPoints = report.byDay.map((row) => {
    const date = new Date(`${row.label}T12:00:00`);
    return {
      label: `${date.getDate()}/${date.getMonth() + 1}`,
      value: row.revenueCents,
      secondary: row.profitCents,
    };
  });

  const avgTicket = report.totals.orders
    ? Math.round(report.totals.revenueCents / report.totals.orders)
    : 0;
  const marginPct = report.totals.revenueCents
    ? (report.totals.profitCents / report.totals.revenueCents) * 100
    : 0;

  return (
    <div>
      <PageHeader
        title="Reportes de ventas y ganancias"
        description={`Periodo del ${formatDate(fromDate)} al ${formatDate(new Date(`${to}T12:00:00`))}`}
      />

      <Card className="mb-5 p-4">
        <RangePicker from={from} to={to} />
      </Card>

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Ingresos", value: formatMoney(report.totals.revenueCents, currency) },
          { label: "Costo de venta", value: formatMoney(report.totals.costCents, currency) },
          {
            label: "Ganancia neta",
            value: formatMoney(report.totals.profitCents, currency),
            accent: true,
          },
          { label: "Ventas", value: formatNumber(report.totals.orders) },
          { label: "Ticket promedio", value: formatMoney(avgTicket, currency) },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">
              {stat.label}
            </p>
            <p
              className={`mt-1.5 text-lg font-semibold ${stat.accent ? "text-emerald-700" : "text-slate-900"}`}
            >
              {stat.value}
            </p>
          </Card>
        ))}
      </div>

      <Card className="mb-5 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Evolución del periodo
            </h2>
            <p className="text-xs text-slate-500">
              Margen promedio {marginPct.toFixed(1)}% ·{" "}
              {formatNumber(report.totals.units)} unidades vendidas
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="flex items-center gap-1.5 text-slate-500">
              <span className="h-2 w-4 rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400" />
              Ingresos
            </span>
            <span className="flex items-center gap-1.5 text-slate-500">
              <span className="h-0.5 w-4 rounded-full bg-amber-400" />
              Ganancia
            </span>
          </div>
        </div>
        {dailyPoints.length === 0 ? (
          <EmptyState
            icon="📉"
            title="Sin ventas registradas"
            description="Selecciona otro rango de fechas o registra ventas para ver la evolución."
          />
        ) : (
          <AreaTrend points={dailyPoints} currency={currency} />
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <RankTable
          title="Ventas por categoría"
          subtitle="Qué líneas de producto generan más ingresos"
          rows={report.byCategory}
          currency={currency}
          unitsLabel="Tickets"
        />
        <RankTable
          title="Ventas por forma de pago"
          subtitle="Cómo te pagan tus clientes"
          rows={report.byPayment}
          currency={currency}
          unitsLabel="Ventas"
        />
      </div>

      <div className="mt-4">
        <RankTable
          title="Top 15 productos"
          subtitle="Ordenados por ingresos generados en el periodo"
          rows={report.byProduct}
          currency={currency}
          unitsLabel="Unidades"
        />
      </div>
    </div>
  );
}
