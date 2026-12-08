"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/AppShell";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Skeleton,
} from "@/components/ui";
import { useToast } from "@/components/toast";
import { formatDateTime, formatMoney, formatNumber } from "@/lib/money";
import type { SaleRow } from "@/lib/types";

const PAYMENT_TONE: Record<string, "emerald" | "sky" | "violet" | "slate"> = {
  efectivo: "emerald",
  transferencia: "violet",
  "crédito bancario": "sky",
};

function todayInput(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

export function SalesClient({
  initialSales,
  currency,
  esJefe,
}: {
  initialSales: SaleRow[];
  currency: string;
  esJefe: boolean;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [items, setItems] = useState<SaleRow[]>(initialSales);
  const [from, setFrom] = useState(todayInput(-30));
  const [to, setTo] = useState(todayInput());
  const [query, setQuery] = useState("");
  const [vendedor, setVendedor] = useState("");
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<SaleRow | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<SaleRow | null>(null);
  const [claveCancelar, setClaveCancelar] = useState("");
  const [errorCancelar, setErrorCancelar] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const vendedores = useMemo(() => {
    const nombres = new Set<string>();
    for (const sale of items) if (sale.sellerName) nombres.add(sale.sellerName);
    return [...nombres].sort((a, b) => a.localeCompare(b));
  }, [items]);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return items.filter((sale) => {
      if (vendedor && sale.sellerName !== vendedor) return false;
      if (!term) return true;
      return (
        sale.folio.toLowerCase().includes(term) ||
        (sale.customerName ?? "").toLowerCase().includes(term) ||
        (sale.sellerName ?? "").toLowerCase().includes(term)
      );
    });
  }, [items, query, vendedor]);

  const totals = useMemo(
    () =>
      visible.reduce(
        (acc, sale) => {
          acc.revenue += sale.totalCents;
          acc.cost += sale.costCents;
          acc.profit += sale.profitCents;
          acc.count += 1;
          return acc;
        },
        { revenue: 0, cost: 0, profit: 0, count: 0 },
      ),
    [visible],
  );

  async function applyRange() {
    setLoading(true);
    try {
      const response = await fetch(`/api/sales?from=${from}&to=${to}`);
      const data = await response.json();
      if (response.ok) setItems(data as SaleRow[]);
      else push(data.error ?? "No se pudo filtrar.", "error");
    } catch {
      push("Error de conexión al filtrar ventas.", "error");
    } finally {
      setLoading(false);
    }
  }

  async function openDetail(sale: SaleRow) {
    setDetail(sale);
    setDetailLoading(true);
    try {
      const response = await fetch(`/api/sales/${sale.id}`);
      const data = await response.json();
      if (response.ok) setDetail(data as SaleRow);
    } catch {
      push("No se pudo cargar el detalle.", "error");
    } finally {
      setDetailLoading(false);
    }
  }

  function abrirCancelar(sale: SaleRow) {
    setPendingDelete(sale);
    setClaveCancelar("");
    setErrorCancelar(null);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    if (!claveCancelar) {
      setErrorCancelar("Escribe tu contraseña para confirmar.");
      return;
    }
    setDeleting(true);
    setErrorCancelar(null);
    try {
      const response = await fetch(`/api/sales/${pendingDelete.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: claveCancelar }),
      });
      if (!response.ok) {
        const data = await response.json();
        setErrorCancelar(data.error ?? "No se pudo cancelar la venta.");
        setDeleting(false);
        return;
      }
      setItems((prev) => prev.filter((sale) => sale.id !== pendingDelete.id));
      push("Venta cancelada. La existencia fue devuelta al almacén.");
      router.refresh();
      setPendingDelete(null);
    } catch {
      setErrorCancelar("No se pudo conectar con el servidor.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Historial de ventas"
        description="Consulta cada venta con su total, costo y ganancia. Cancelar una venta devuelve la mercancía al almacén."
        actions={
          <Link
            href="/ventas/nueva"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500"
          >
            + Registrar venta
          </Link>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(esJefe
          ? [
              { label: "Ventas en el periodo", value: formatNumber(totals.count) },
              { label: "Ingresos", value: formatMoney(totals.revenue, currency) },
              { label: "Costo de mercancía", value: formatMoney(totals.cost, currency) },
              { label: "Ganancia", value: formatMoney(totals.profit, currency), accent: true },
            ]
          : [
              { label: "Ventas en el periodo", value: formatNumber(totals.count) },
              { label: "Total cobrado", value: formatMoney(totals.revenue, currency) },
            ]
        ).map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">
              {stat.label}
            </p>
            <p
              className={`mt-1.5 text-xl font-semibold ${stat.accent ? "text-emerald-700" : "text-slate-900"}`}
            >
              {stat.value}
            </p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-end gap-3 border-b border-slate-200 p-4">
          <Field label="Desde" className="w-36">
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="Hasta" className="w-36">
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <Button variant="subtle" onClick={applyRange} loading={loading}>
            Aplicar
          </Button>
          {esJefe && vendedores.length > 0 ? (
            <Field label="Vendedor" className="w-44">
              <Select
                value={vendedor}
                onChange={(evento) => setVendedor(evento.target.value)}
              >
                <option value="">Todos</option>
                {vendedores.map((nombre) => (
                  <option key={nombre} value={nombre}>
                    {nombre}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          <div className="ml-auto min-w-[200px] flex-1">
            <Field label="Buscar">
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Folio o cliente…"
              />
            </Field>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon="🧾"
              title="Sin ventas en este periodo"
              description="Ajusta el rango de fechas o registra una nueva venta para verla reflejada aquí."
              action={
                <Link
                  href="/ventas/nueva"
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Registrar venta
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Folio</th>
                  <th className="px-4 py-2.5 font-medium">Fecha</th>
                  <th className="px-4 py-2.5 font-medium">Cliente</th>
                  {esJefe ? (
                    <th className="px-4 py-2.5 font-medium">Vendió</th>
                  ) : null}
                  <th className="px-4 py-2.5 font-medium">Pago</th>
                  <th className="px-4 py-2.5 text-right font-medium">Artículos</th>
                  <th className="px-4 py-2.5 text-right font-medium">Total</th>
                  {esJefe ? (
                    <th className="px-4 py-2.5 text-right font-medium">Ganancia</th>
                  ) : null}
                  <th className="px-4 py-2.5 text-right font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {visible.map((sale) => (
                  <tr key={sale.id} className="transition hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs text-emerald-600">
                      {sale.folio}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(sale.soldAt)}
                    </td>
                    <td className="px-4 py-3 text-slate-800">
                      {sale.customerName ?? "Mostrador"}
                    </td>
                    {esJefe ? (
                      <td className="px-4 py-3">
                        {sale.sellerName ? (
                          <span className="inline-flex items-center gap-1.5 text-sm text-slate-700">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600">
                              {sale.sellerName.slice(0, 2).toUpperCase()}
                            </span>
                            {sale.sellerName}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    ) : null}
                    <td className="px-4 py-3">
                      <Badge tone={PAYMENT_TONE[sale.paymentMethod] ?? "slate"}>
                        {sale.paymentMethod}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">
                      {sale.itemCount}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">
                      {formatMoney(sale.totalCents, currency)}
                    </td>
                    {esJefe ? (
                      <td className="px-4 py-3 text-right text-emerald-600">
                        {formatMoney(sale.profitCents, currency)}
                      </td>
                    ) : null}
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => openDetail(sale)}>
                          Ver
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => abrirCancelar(sale)}
                        >
                          Cancelar
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={detail !== null}
        onClose={() => setDetail(null)}
        title={`Venta ${detail?.folio ?? ""}`}
        description={detail ? formatDateTime(detail.soldAt) : undefined}
        width="max-w-2xl"
      >
        {detailLoading || !detail?.items ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <div className="rounded-lg bg-slate-100 p-3">
                <p className="text-slate-500">Cliente</p>
                <p className="mt-0.5 font-medium text-slate-800">
                  {detail.customerName ?? "Mostrador"}
                </p>
              </div>
              {esJefe ? (
                <div className="rounded-lg bg-slate-100 p-3">
                  <p className="text-slate-500">Vendió</p>
                  <p className="mt-0.5 font-medium text-slate-800">
                    {detail.sellerName ?? "—"}
                  </p>
                </div>
              ) : null}
              <div className="rounded-lg bg-slate-100 p-3">
                <p className="text-slate-500">Forma de pago</p>
                <p className="mt-0.5 font-medium capitalize text-slate-800">
                  {detail.paymentMethod}
                </p>
              </div>
              {esJefe ? (
                <>
                  <div className="rounded-lg bg-slate-100 p-3">
                    <p className="text-slate-500">Costo</p>
                    <p className="mt-0.5 font-medium text-slate-800">
                      {formatMoney(detail.costCents, currency)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-emerald-50 p-3 ring-1 ring-inset ring-emerald-200">
                    <p className="text-emerald-600/80">Ganancia</p>
                    <p className="mt-0.5 font-semibold text-emerald-700">
                      {formatMoney(detail.profitCents, currency)}
                    </p>
                  </div>
                </>
              ) : null}
            </div>

            <div className="overflow-hidden rounded-lg border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-100 text-left text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-medium">Producto</th>
                    <th className="px-3 py-2 text-right font-medium">Cant.</th>
                    <th className="px-3 py-2 text-right font-medium">Precio</th>
                    <th className="px-3 py-2 text-right font-medium">Importe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {detail.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2">
                        <p className="text-slate-800">{item.productName}</p>
                        <p className="text-[11px] text-slate-500">{item.sku}</p>
                      </td>
                      <td className="px-3 py-2 text-right text-slate-700">
                        {item.quantity}
                      </td>
                      <td className="px-3 py-2 text-right text-slate-700">
                        {formatMoney(item.unitPriceCents, currency)}
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-slate-900">
                        {formatMoney(item.lineTotalCents, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="ml-auto w-full max-w-xs space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span>{formatMoney(detail.subtotalCents, currency)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>Descuento</span>
                <span>-{formatMoney(detail.discountCents, currency)}</span>
              </div>
              {detail.surchargeCents > 0 ? (
                <div className="flex justify-between text-violet-700">
                  <span>Recargo transferencia ({detail.surchargePercent}%)</span>
                  <span>+{formatMoney(detail.surchargeCents, currency)}</span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-slate-200 pt-1.5 text-base font-semibold text-slate-900">
                <span>Total</span>
                <span>{formatMoney(detail.totalCents, currency)}</span>
              </div>
            </div>

            {detail.note ? (
              <p className="rounded-lg bg-slate-100 p-3 text-xs text-slate-500">
                {detail.note}
              </p>
            ) : null}
          </div>
        )}
      </Modal>

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Cancelar venta"
        description={`Venta ${pendingDelete?.folio ?? ""}`}
        width="max-w-md"
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
            Se eliminará la venta y los productos <strong>regresarán al
            almacén</strong>. Esta acción no se puede deshacer.
          </div>

          <Field
            label="Escribe tu contraseña para confirmar"
            hint="Se pide por seguridad, para que nadie cancele ventas sin permiso."
          >
            <Input
              type="password"
              value={claveCancelar}
              onChange={(evento) => setClaveCancelar(evento.target.value)}
              placeholder="Tu contraseña"
              autoFocus
              onKeyDown={(evento) => {
                if (evento.key === "Enter") confirmDelete();
              }}
            />
          </Field>

          {errorCancelar ? (
            <div className="animate-fade-up rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {errorCancelar}
            </div>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              No cancelar
            </Button>
            <Button variant="danger" onClick={confirmDelete} loading={deleting}>
              Sí, cancelar venta
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
