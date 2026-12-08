import Link from "next/link";
import { AreaTrend, BarSeries, DonutChart } from "@/components/charts";
import { Badge, Card, EmptyState } from "@/components/ui";
import { negocioDe, requireJefe } from "@/lib/session";
import { formatCompactMoney, formatDateTime, formatMoney, formatNumber } from "@/lib/money";
import { getDashboardData, type PeriodStat } from "@/lib/queries";
import { COLOR_DOTS } from "@/lib/types";

export const dynamic = "force-dynamic";

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function delta(current: number, previous: number): number | null {
  if (!previous) return current > 0 ? 100 : null;
  return ((current - previous) / previous) * 100;
}

function DeltaTag({ value, label }: { value: number | null; label: string }) {
  if (value === null) {
    return <span className="text-[11px] text-slate-500">{label}</span>;
  }
  const up = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-medium ${up ? "text-emerald-600" : "text-rose-600"}`}
    >
      <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
        <path
          d={up ? "M6 2.5v7M6 2.5 2.8 5.7M6 2.5l3.2 3.2" : "M6 9.5v-7M6 9.5 2.8 6.3M6 9.5l3.2-3.2"}
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      {Math.abs(value).toFixed(1)}%
      <span className="font-normal text-slate-500">{label}</span>
    </span>
  );
}

function KpiCard({
  label,
  value,
  sub,
  accent,
  footer,
  icon,
}: {
  label: string;
  value: string;
  sub?: string;
  accent: string;
  footer?: React.ReactNode;
  icon: string;
}) {
  return (
    <Card className="relative overflow-hidden p-5">
      <div
        className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full opacity-25 blur-2xl"
        style={{ background: accent }}
      />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            {value}
          </p>
          {sub ? <p className="mt-0.5 text-xs text-slate-500">{sub}</p> : null}
        </div>
        <span className="text-lg opacity-80">{icon}</span>
      </div>
      {footer ? <div className="mt-3">{footer}</div> : null}
    </Card>
  );
}

function margin(stat: PeriodStat): string {
  if (!stat.revenueCents) return "0%";
  return `${((stat.profitCents / stat.revenueCents) * 100).toFixed(1)}%`;
}

export default async function DashboardPage() {
  const user = await requireJefe();
  // El almacén pertenece al negocio, no a quien lo está mirando.
  const negocioId = negocioDe(user);

  const data = await getDashboardData(negocioId);
  const currency = user.currency;
  const now = new Date();

  const dailyPoints = data.dailySeries.map((point) => {
    const date = new Date(`${point.day}T12:00:00`);
    return {
      label: `${date.getDate()}/${date.getMonth() + 1}`,
      value: point.revenueCents,
      secondary: point.profitCents,
    };
  });

  const monthlyPoints = data.monthlySeries.map((point) => {
    const monthIndex = Number(point.month.split("-")[1]) - 1;
    return { label: MONTHS[monthIndex] ?? point.month, value: point.revenueCents };
  });

  const donut = data.categoryBreakdown.map((row) => ({
    label: row.name,
    value: row.revenueCents,
    color: COLOR_DOTS[row.color] ?? "#64748b",
  }));

  const potentialProfit =
    data.inventory.retailValueCents - data.inventory.costValueCents;

  const isNew = data.inventory.products === 0;

  if (isNew) {
    const tieneCategorias = data.inventory.categories > 0;

    const steps = [
      {
        n: "1",
        icon: "🏷️",
        title: "Crea tus categorías",
        text: "Agrupa la mercancía: Abarrotes, Bebidas, Limpieza… Sirven para saber después qué tipo de producto te deja más dinero.",
        href: "/categorias",
        cta: "Ir a Categorías",
        hecho: tieneCategorias,
      },
      {
        n: "2",
        icon: "📦",
        title: "Captura tus productos",
        text: "Lo más importante: por cada artículo pon el precio COSTO (lo que tú pagas) y el precio de VENTA (lo que cobras).",
        href: "/productos",
        cta: "Agregar mi primer producto",
        hecho: false,
        destacado: true,
      },
      {
        n: "3",
        icon: "🧾",
        title: "Registra tus ventas",
        text: "Cada vez que vendas algo, anótalo aquí. La existencia baja sola del almacén, sin que hagas cuentas.",
        href: "/ventas/nueva",
        cta: "Registrar venta",
        hecho: false,
      },
      {
        n: "4",
        icon: "📈",
        title: "Revisa tus ganancias",
        text: "Esta misma pantalla te mostrará cuánto vendiste y cuánto ganaste hoy, este mes y este año.",
        href: "/reportes",
        cta: "Ver reportes",
        hecho: false,
      },
    ];

    const completados = steps.filter((s) => s.hecho).length;

    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-600">
            Primeros pasos
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            ¡Bienvenido, {user.name.split(" ")[0]}! 👋
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Tu almacén está vacío y listo para usarse. Sigue estos cuatro pasos y
            en unos minutos tendrás el control completo de {user.businessName}.
          </p>

          <div className="mt-4 flex items-center gap-3">
            <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
                style={{ width: `${(completados / steps.length) * 100}%` }}
              />
            </div>
            <span className="text-xs text-slate-500">
              {completados} de {steps.length} listos
            </span>
          </div>
        </div>

        <Card className="flex flex-wrap items-center gap-3 border-sky-500/25 bg-sky-50 p-4">
          <span className="text-xl">💡</span>
          <p className="min-w-0 flex-1 text-xs leading-relaxed text-sky-100/85">
            <strong className="text-sky-800">¿Primera vez usando el sistema?</strong>{" "}
            En cualquier pantalla verás abajo a la derecha el botón verde{" "}
            <span className="whitespace-nowrap rounded bg-emerald-500/20 px-1.5 py-0.5 font-medium text-emerald-700">
              ? ¿Cómo funciona esto?
            </span>{" "}
            Tócalo y te explica, paso a paso, para qué sirve la pantalla donde
            estés.
          </p>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          {steps.map((step) => (
            <Card
              key={step.n}
              className={`flex flex-col p-5 ${
                step.destacado
                  ? "border-emerald-500/40 ring-1 ring-emerald-200"
                  : ""
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-lg">
                  {step.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold ${
                        step.hecho
                          ? "bg-emerald-600 text-white"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {step.hecho ? "✓" : step.n}
                    </span>
                    <h2 className="text-sm font-semibold text-slate-900">
                      {step.title}
                    </h2>
                    {step.hecho ? (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                        Listo
                      </span>
                    ) : null}
                    {step.destacado ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
                        Empieza aquí
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    {step.text}
                  </p>
                </div>
              </div>
              <Link
                href={step.href}
                className={`mt-4 inline-flex w-full items-center justify-center rounded-lg px-3 py-2 text-xs font-medium transition ${
                  step.destacado
                    ? "bg-emerald-600 font-semibold text-white hover:bg-emerald-500"
                    : "border border-slate-300 text-slate-800 hover:border-emerald-500/40 hover:bg-emerald-50 hover:text-emerald-700"
                }`}
              >
                {step.cta} →
              </Link>
            </Card>
          ))}
        </div>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900">
            Lo que verás aquí cuando empieces a vender
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            Este panel se llena solo conforme registras ventas.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Ventas de hoy", icon: "💵" },
              { label: "Ganancia de hoy", icon: "📈" },
              { label: "Ventas del mes", icon: "🗓️" },
              { label: `Ventas ${now.getFullYear()}`, icon: "🏆" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-[11px] uppercase tracking-wider text-slate-500">
                    {item.label}
                  </p>
                  <span className="opacity-50">{item.icon}</span>
                </div>
                <p className="mt-2 text-xl font-semibold text-slate-500">
                  {formatMoney(0, currency)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-600">
            {new Intl.DateTimeFormat("es-MX", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            }).format(now)}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Hola, {user.name.split(" ")[0]} 👋
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Este es el resumen financiero y de existencias de {user.businessName}.
          </p>
        </div>
        <Link
          href="/ventas/nueva"
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500"
        >
          + Registrar venta
        </Link>
      </div>

      {/* KPIs principales */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Ventas de hoy"
          icon="💵"
          accent="#10b981"
          value={formatMoney(data.today.revenueCents, currency)}
          sub={`${data.today.orders} ventas · ${formatNumber(data.today.units)} unidades`}
          footer={
            <DeltaTag value={delta(data.today.revenueCents, data.yesterday.revenueCents)} label="vs ayer" />
          }
        />
        <KpiCard
          label="Ganancia de hoy"
          icon="📈"
          accent="#22d3ee"
          value={formatMoney(data.today.profitCents, currency)}
          sub={`Margen ${margin(data.today)} · costo ${formatCompactMoney(data.today.costCents, currency)}`}
          footer={
            <DeltaTag value={delta(data.today.profitCents, data.yesterday.profitCents)} label="vs ayer" />
          }
        />
        <KpiCard
          label="Ventas del mes"
          icon="🗓️"
          accent="#8b5cf6"
          value={formatMoney(data.month.revenueCents, currency)}
          sub={`Ganancia ${formatMoney(data.month.profitCents, currency)}`}
          footer={
            <DeltaTag
              value={delta(data.month.revenueCents, data.prevMonth.revenueCents)}
              label="vs mes anterior"
            />
          }
        />
        <KpiCard
          label={`Ventas ${now.getFullYear()} (al día)`}
          icon="🏆"
          accent="#f59e0b"
          value={formatMoney(data.year.revenueCents, currency)}
          sub={`Ganancia ${formatMoney(data.year.profitCents, currency)}`}
          footer={
            <DeltaTag
              value={delta(data.year.revenueCents, data.prevYear.revenueCents)}
              label="vs año anterior"
            />
          }
        />
      </div>

      {/* Gráficas */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Ventas de los últimos 14 días
              </h2>
              <p className="text-xs text-slate-500">
                Ingresos totales y ganancia neta por día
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
          <AreaTrend points={dailyPoints} currency={currency} />
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900">
            Ingresos por categoría
          </h2>
          <p className="mb-4 text-xs text-slate-500">Mes en curso</p>
          <DonutChart slices={donut} currency={currency} />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Ventas mensuales de {now.getFullYear()}
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            Acumulado hasta la fecha: {formatMoney(data.year.revenueCents, currency)}
          </p>
          <BarSeries points={monthlyPoints} currency={currency} />
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-slate-900">Valor del almacén</h2>
          <p className="mb-4 text-xs text-slate-500">Inventario actual valorizado</p>
          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-lg bg-slate-100 px-3 py-2.5">
              <dt className="text-slate-500">Costo del inventario</dt>
              <dd className="font-semibold text-slate-900">
                {formatMoney(data.inventory.costValueCents, currency)}
              </dd>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-100 px-3 py-2.5">
              <dt className="text-slate-500">Valor a precio de venta</dt>
              <dd className="font-semibold text-slate-900">
                {formatMoney(data.inventory.retailValueCents, currency)}
              </dd>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2.5 ring-1 ring-inset ring-emerald-200">
              <dt className="text-emerald-700">Ganancia potencial</dt>
              <dd className="font-semibold text-emerald-700">
                {formatMoney(potentialProfit, currency)}
              </dd>
            </div>
          </dl>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-slate-200 p-2.5">
              <p className="text-lg font-semibold text-slate-900">
                {formatNumber(data.inventory.products)}
              </p>
              <p className="text-[10px] uppercase tracking-wide text-slate-500">
                Productos
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-2.5">
              <p className="text-lg font-semibold text-slate-900">
                {formatNumber(data.inventory.units)}
              </p>
              <p className="text-[10px] uppercase tracking-wide text-slate-500">
                Unidades
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-2.5">
              <p className="text-lg font-semibold text-amber-700">
                {data.inventory.lowStock + data.inventory.outOfStock}
              </p>
              <p className="text-[10px] uppercase tracking-wide text-slate-500">
                Alertas
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Productos más vendidos
              </h2>
              <p className="text-xs text-slate-500">Mes en curso, por ingresos</p>
            </div>
            <Link href="/reportes" className="text-xs text-emerald-600 hover:text-emerald-700">
              Ver reportes →
            </Link>
          </div>
          {data.topProducts.length === 0 ? (
            <EmptyState
              icon="🛒"
              title="Todavía no hay ventas este mes"
              description="En cuanto registres una venta, aquí verás qué productos generan más ingresos."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="pb-2 font-medium">Producto</th>
                    <th className="pb-2 text-right font-medium">Unidades</th>
                    <th className="pb-2 text-right font-medium">Ingresos</th>
                    <th className="pb-2 text-right font-medium">Ganancia</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.topProducts.map((product) => (
                    <tr key={`${product.productId}-${product.sku}`} className="hover:bg-slate-50">
                      <td className="py-2.5">
                        <p className="font-medium text-slate-800">{product.name}</p>
                        <p className="text-[11px] text-slate-500">{product.sku}</p>
                      </td>
                      <td className="py-2.5 text-right text-slate-700">
                        {formatNumber(product.units)}
                      </td>
                      <td className="py-2.5 text-right font-medium text-slate-900">
                        {formatMoney(product.revenueCents, currency)}
                      </td>
                      <td className="py-2.5 text-right text-emerald-600">
                        {formatMoney(product.profitCents, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Alertas de existencias
              </h2>
              <p className="text-xs text-slate-500">Por debajo del mínimo</p>
            </div>
            <Link href="/productos" className="text-xs text-emerald-600 hover:text-emerald-700">
              Ver todo →
            </Link>
          </div>
          {data.lowStockProducts.length === 0 ? (
            <EmptyState
              icon="✅"
              title="Todo en orden"
              description="Ningún producto está por debajo de su existencia mínima."
            />
          ) : (
            <ul className="space-y-2">
              {data.lowStockProducts.map((product) => (
                <li
                  key={product.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-slate-800">{product.name}</p>
                    <p className="text-[11px] text-slate-500">
                      Mínimo {product.minStock} {product.unit}
                    </p>
                  </div>
                  <Badge tone={product.stock <= 0 ? "rose" : "amber"}>
                    {product.stock <= 0 ? "Agotado" : `${product.stock} restantes`}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Últimas ventas</h2>
            <p className="text-xs text-slate-500">Movimientos más recientes de caja</p>
          </div>
          <Link href="/ventas" className="text-xs text-emerald-600 hover:text-emerald-700">
            Ver historial →
          </Link>
        </div>
        {data.recentSales.length === 0 ? (
          <EmptyState
            icon="🧾"
            title="Aún no registras ventas"
            description="Registra tu primera venta para comenzar a medir tus ingresos y ganancias."
            action={
              <Link
                href="/ventas/nueva"
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Registrar venta
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="pb-2 font-medium">Folio</th>
                  <th className="pb-2 font-medium">Cliente</th>
                  <th className="pb-2 font-medium">Fecha</th>
                  <th className="pb-2 text-right font-medium">Artículos</th>
                  <th className="pb-2 text-right font-medium">Total</th>
                  <th className="pb-2 text-right font-medium">Ganancia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.recentSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-slate-50">
                    <td className="py-2.5 font-mono text-xs text-emerald-600">
                      {sale.folio}
                    </td>
                    <td className="py-2.5 text-slate-700">
                      {sale.customerName ?? "Mostrador"}
                    </td>
                    <td className="py-2.5 text-xs text-slate-500">
                      {formatDateTime(sale.soldAt)}
                    </td>
                    <td className="py-2.5 text-right text-slate-700">{sale.items}</td>
                    <td className="py-2.5 text-right font-medium text-slate-900">
                      {formatMoney(sale.totalCents, currency)}
                    </td>
                    <td className="py-2.5 text-right text-emerald-600">
                      {formatMoney(sale.profitCents, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
