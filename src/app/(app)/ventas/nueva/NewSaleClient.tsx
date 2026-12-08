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
  Select,
  Textarea,
} from "@/components/ui";
import { useToast } from "@/components/toast";
import { centsToInput, formatMoney, pasoMoneda, usaCentavos } from "@/lib/money";
import type { ProductRow } from "@/lib/types";
import { QrCobro, type TarjetaSimple } from "@/components/QrCobro";

type Line = {
  productId: number;
  name: string;
  sku: string;
  unit: string;
  quantity: number;
  priceCents: number;
  costCents: number;
  maxStock: number;
};

export function NewSaleClient({
  products,
  currency,
  cards,
  esJefe,
}: {
  products: ProductRow[];
  currency: string;
  cards: TarjetaSimple[];
  esJefe: boolean;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [query, setQuery] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("efectivo");
  const [qrAbierto, setQrAbierto] = useState(false);
  const [recargo, setRecargo] = useState("0");
  const [cantidades, setCantidades] = useState<Record<number, string>>({});

  function cantidadDe(id: number): number {
    const valor = Number(cantidades[id] ?? "");
    return Number.isFinite(valor) && valor > 0 ? Math.round(valor) : 1;
  }

  function agregarConCantidad(product: ProductRow) {
    addProduct(product, cantidadDe(product.id));
    setCantidades((previo) => ({ ...previo, [product.id]: "" }));
  }
  const [discount, setDiscount] = useState(usaCentavos(currency) ? "0.00" : "0");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    const base = term
      ? products.filter(
          (product) =>
            product.name.toLowerCase().includes(term) ||
            product.sku.toLowerCase().includes(term) ||
            (product.categoryName ?? "").toLowerCase().includes(term),
        )
      : products;
    return base.slice(0, 40);
  }, [products, query]);

  function addProduct(product: ProductRow, cantidad = 1) {
    if (product.stock <= 0) {
      push(`"${product.name}" está agotado.`, "error");
      return;
    }
    const pedidas = Math.max(1, Math.round(cantidad));

    setLines((prev) => {
      const existing = prev.find((line) => line.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          push(`Solo hay ${product.stock} ${product.unit} de "${product.name}".`, "error");
          return prev;
        }
        const nueva = Math.min(existing.quantity + pedidas, product.stock);
        if (nueva < existing.quantity + pedidas) {
          push(`Solo quedaban ${product.stock} ${product.unit} de "${product.name}".`, "info");
        }
        return prev.map((line) =>
          line.productId === product.id ? { ...line, quantity: nueva } : line,
        );
      }
      const inicial = Math.min(pedidas, product.stock);
      if (inicial < pedidas) {
        push(`Solo hay ${product.stock} ${product.unit} de "${product.name}".`, "info");
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          sku: product.sku,
          unit: product.unit,
          quantity: inicial,
          priceCents: product.priceCents,
          costCents: product.costCents,
          maxStock: product.stock,
        },
      ];
    });
  }

  function updateQuantity(productId: number, quantity: number) {
    setLines((prev) =>
      prev.map((line) =>
        line.productId === productId
          ? {
              ...line,
              quantity: Math.max(1, Math.min(quantity, line.maxStock)),
            }
          : line,
      ),
    );
  }

  function updatePrice(productId: number, value: string) {
    const cents = Math.round(Number(value || 0) * 100);
    setLines((prev) =>
      prev.map((line) =>
        line.productId === productId
          ? { ...line, priceCents: Number.isFinite(cents) ? cents : line.priceCents }
          : line,
      ),
    );
  }

  const subtotal = lines.reduce(
    (sum, line) => sum + line.priceCents * line.quantity,
    0,
  );
  const cost = lines.reduce((sum, line) => sum + line.costCents * line.quantity, 0);
  const discountCents = Math.min(
    Math.round(Number(discount || 0) * 100) || 0,
    subtotal,
  );

  /* Recargo: solo se cobra cuando el pago es por transferencia. */
  const porciento =
    paymentMethod === "transferencia"
      ? Math.max(0, Math.min(Math.round(Number(recargo || 0)) || 0, 100))
      : 0;
  const baseRecargo = subtotal - discountCents;
  const recargoCents = Math.round((baseRecargo * porciento) / 100);

  const total = baseRecargo + recargoCents;
  const profit = total - cost;

  async function submit() {
    if (lines.length === 0) {
      setError("Agrega al menos un producto a la venta.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          paymentMethod,
          discount,
          surchargePercent: porciento,
          note,
          items: lines.map((line) => ({
            productId: line.productId,
            quantity: line.quantity,
            price: centsToInput(line.priceCents, currency),
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "No se pudo registrar la venta.");
        push(data.error ?? "No se pudo registrar la venta.", "error");
        setSaving(false);
        return;
      }
      push(`Venta ${data.folio} registrada por ${formatMoney(total, currency)}.`);
      router.push("/ventas");
      router.refresh();
    } catch {
      setError("Error de conexión. Intenta de nuevo.");
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Registrar venta"
        description="Selecciona los productos vendidos. La existencia se descuenta automáticamente del almacén."
        actions={
          <Link
            href="/ventas"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 transition hover:border-slate-400"
          >
            Volver al historial
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="overflow-hidden lg:col-span-3">
          <div className="border-b border-slate-200 p-4">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar producto por nombre, SKU o categoría…"
              autoFocus
            />
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              Escribe la cantidad en la casilla y toca{" "}
              <strong className="text-slate-700">Agregar</strong>. Por ejemplo:
              5 arroz, 24 refrescos… Puedes poner todos los productos que
              quieras en la misma venta.
            </p>
          </div>
          {results.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon="🔍"
                title="Sin coincidencias"
                description="No encontramos productos activos con ese término de búsqueda."
              />
            </div>
          ) : (
            <ul className="max-h-[560px] divide-y divide-slate-200 overflow-y-auto">
              {results.map((product) => {
                const inCart = lines.find((line) => line.productId === product.id);
                return (
                  <li
                    key={product.id}
                    className={`flex items-center gap-3 px-4 py-3 ${
                      product.stock <= 0 ? "opacity-40" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-xs font-semibold text-slate-700">
                      {product.name.slice(0, 2).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {product.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatMoney(product.priceCents, currency)} ·{" "}
                        <span
                          className={
                            product.stock <= product.minStock
                              ? "text-amber-600"
                              : "text-slate-500"
                          }
                        >
                          quedan {product.stock} {product.unit}
                        </span>
                        {inCart ? (
                          <span className="ml-1 font-medium text-emerald-700">
                            · {inCart.quantity} en el ticket
                          </span>
                        ) : null}
                      </p>
                    </div>

                    {/* Escribe la cantidad y agrégala de una vez */}
                    <div className="flex shrink-0 items-center gap-1.5">
                      <input
                        type="number"
                        min="1"
                        max={product.stock}
                        value={cantidades[product.id] ?? ""}
                        placeholder="1"
                        disabled={product.stock <= 0}
                        onChange={(evento) =>
                          setCantidades((previo) => ({
                            ...previo,
                            [product.id]: evento.target.value,
                          }))
                        }
                        onKeyDown={(evento) => {
                          if (evento.key === "Enter") {
                            evento.preventDefault();
                            agregarConCantidad(product);
                          }
                        }}
                        className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-center text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500 disabled:bg-slate-100"
                        aria-label={`Cantidad de ${product.name}`}
                      />
                      <button
                        type="button"
                        onClick={() => agregarConCantidad(product)}
                        disabled={product.stock <= 0}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-300"
                      >
                        Agregar
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Card className="p-4">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">
              Ticket de venta
            </h2>
            {lines.length === 0 ? (
              <EmptyState
                icon="🧺"
                title="Ticket vacío"
                description="Escribe la cantidad junto a un producto y toca Agregar. Puedes sumar todos los productos que necesites."
              />
            ) : (
              <ul className="space-y-2">
                {lines.map((line) => (
                  <li
                    key={line.productId}
                    className="animate-fade-up rounded-lg border border-slate-200 bg-slate-50 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {line.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {line.sku} · máx. {line.maxStock}
                        </p>
                      </div>
                      <button
                        onClick={() =>
                          setLines((prev) =>
                            prev.filter((item) => item.productId !== line.productId),
                          )
                        }
                        className="rounded p-1 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Quitar"
                      >
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                          <path
                            d="M4 4l8 8M12 4l-8 8"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                          />
                        </svg>
                      </button>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex items-center rounded-lg border border-slate-300">
                        <button
                          onClick={() => updateQuantity(line.productId, line.quantity - 1)}
                          className="px-2.5 py-1 text-slate-500 transition hover:text-slate-900"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min="1"
                          max={line.maxStock}
                          value={line.quantity}
                          onChange={(event) =>
                            updateQuantity(line.productId, Number(event.target.value) || 1)
                          }
                          className="w-14 bg-transparent text-center text-sm font-semibold text-slate-900 outline-none"
                        />
                        <button
                          onClick={() => updateQuantity(line.productId, line.quantity + 1)}
                          className="px-2.5 py-1 text-slate-500 transition hover:text-slate-900"
                        >
                          +
                        </button>
                      </div>
                      {esJefe ? (
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                          <span>$</span>
                          <input
                            value={centsToInput(line.priceCents, currency)}
                            onChange={(event) =>
                              updatePrice(line.productId, event.target.value)
                            }
                            className="w-16 rounded border border-slate-300 bg-white/80 px-1.5 py-1 text-right text-slate-800 outline-none focus:border-emerald-500/60"
                            title="Puedes ajustar el precio de esta venta"
                          />
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">
                          {formatMoney(line.priceCents, currency)} c/u
                        </span>
                      )}
                      <span className="ml-auto text-sm font-semibold text-slate-900">
                        {formatMoney(line.priceCents * line.quantity, currency)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="space-y-3 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Cliente (opcional)">
                <Input
                  value={customerName}
                  onChange={(event) => setCustomerName(event.target.value)}
                  placeholder="Mostrador"
                />
              </Field>
              <Field label="Forma de pago">
                <Select
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                >
                  <option value="efectivo">Efectivo</option>
                  <option value="transferencia">Transferencia</option>
                  <option value="crédito bancario">Crédito bancario</option>
                </Select>
              </Field>
            </div>

            {paymentMethod === "transferencia" ? (
              <button
                type="button"
                onClick={() => setQrAbierto(true)}
                disabled={lines.length === 0}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <rect x="3" y="3" width="7" height="7" rx="1" />
                  <rect x="14" y="3" width="7" height="7" rx="1" />
                  <rect x="3" y="14" width="7" height="7" rx="1" />
                  <path d="M14 14h3v3h-3zM18 18h3v3h-3z" />
                </svg>
                Mostrar QR para que el cliente pague
              </button>
            ) : null}
            {paymentMethod === "transferencia" ? (
              <div className="rounded-xl border border-violet-200 bg-violet-50 p-3">
                <p className="text-xs font-medium text-violet-900">
                  Recargo por transferencia
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-violet-800">
                  Si cobras un por ciento extra por pagar con transferencia,
                  escríbelo aquí. Déjalo en 0 si no aplica.
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {[0, 10, 20, 30].map((valor) => (
                    <button
                      key={valor}
                      type="button"
                      onClick={() => setRecargo(String(valor))}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        porciento === valor
                          ? "bg-violet-600 text-white"
                          : "border border-violet-300 bg-white text-violet-700 hover:bg-violet-100"
                      }`}
                    >
                      {valor === 0 ? "Sin recargo" : `+${valor}%`}
                    </button>
                  ))}
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={recargo}
                      onChange={(evento) => setRecargo(evento.target.value)}
                      className="w-16 rounded-lg border border-violet-300 bg-white px-2 py-1.5 text-right text-xs font-semibold text-violet-900 outline-none focus:border-violet-500"
                      aria-label="Por ciento de recargo"
                    />
                    <span className="text-xs font-medium text-violet-700">%</span>
                  </div>
                </div>

                {porciento > 0 ? (
                  <p className="mt-2 rounded-lg bg-white px-2.5 py-1.5 text-xs text-violet-900">
                    {formatMoney(baseRecargo, currency)} + {porciento}% ={" "}
                    <strong>{formatMoney(total, currency)}</strong>
                  </p>
                ) : null}
              </div>
            ) : null}

            <Field label="Descuento">
              <Input
                type="number"
                min="0"
                step={pasoMoneda(currency)}
                value={discount}
                onChange={(event) => setDiscount(event.target.value)}
              />
            </Field>
            <Field label="Nota">
              <Textarea
                rows={2}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Observaciones de la venta…"
              />
            </Field>

            <dl className="space-y-1.5 border-t border-slate-200 pt-3 text-sm">
              <div className="flex justify-between text-slate-500">
                <dt>Subtotal</dt>
                <dd>{formatMoney(subtotal, currency)}</dd>
              </div>
              <div className="flex justify-between text-slate-500">
                <dt>Descuento</dt>
                <dd>-{formatMoney(discountCents, currency)}</dd>
              </div>
              {esJefe ? (
                <>
                  <div className="flex justify-between text-slate-500">
                    <dt>Costo de mercancía</dt>
                    <dd>{formatMoney(cost, currency)}</dd>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <dt>Ganancia estimada</dt>
                    <dd className="font-semibold">
                      {formatMoney(profit, currency)}
                    </dd>
                  </div>
                </>
              ) : null}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-lg font-semibold text-slate-900">
                <dt>Total</dt>
                <dd>{formatMoney(total, currency)}</dd>
              </div>
            </dl>

            {error ? (
              <div className="rounded-lg border border-rose-500/30 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {error}
              </div>
            ) : null}

            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setLines([]);
                  setDiscount(usaCentavos(currency) ? "0.00" : "0");
                  setRecargo("0");
                  setNote("");
                  setCustomerName("");
                }}
                disabled={lines.length === 0}
              >
                Vaciar
              </Button>
              <Button
                className="flex-1"
                onClick={submit}
                loading={saving}
                disabled={lines.length === 0}
              >
                Cobrar {formatMoney(total, currency)}
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <QrCobro
        abierto={qrAbierto}
        onCerrar={() => setQrAbierto(false)}
        cards={cards}
        centavos={total}
        concepto={customerName || undefined}
      />
    </div>
  );
}
