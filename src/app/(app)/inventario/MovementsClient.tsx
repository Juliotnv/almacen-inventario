"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Textarea,
} from "@/components/ui";
import { useToast } from "@/components/toast";
import {
  centsToInput,
  formatDateTime,
  formatMoney,
  formatNumber,
  pasoMoneda,
} from "@/lib/money";
import type { MovementRow, ProductRow } from "@/lib/types";

const TYPE_META: Record<
  string,
  { label: string; tone: "emerald" | "rose" | "amber" | "sky"; sign: string }
> = {
  entrada: { label: "Entrada", tone: "emerald", sign: "+" },
  salida: { label: "Salida", tone: "rose", sign: "−" },
  ajuste: { label: "Ajuste", tone: "amber", sign: "=" },
  venta: { label: "Venta", tone: "sky", sign: "−" },
};

export function MovementsClient({
  initialMovements,
  products,
  currency,
}: {
  initialMovements: MovementRow[];
  products: ProductRow[];
  currency: string;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [movements, setMovements] = useState<MovementRow[]>(initialMovements);
  const [typeFilter, setTypeFilter] = useState("");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MovementRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [productId, setProductId] = useState("");
  const [type, setType] = useState("entrada");
  const [quantity, setQuantity] = useState("1");
  const [unitCost, setUnitCost] = useState("");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");

  const selectedProduct = products.find((p) => String(p.id) === productId);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return movements.filter((movement) => {
      if (typeFilter && movement.type !== typeFilter) return false;
      if (
        term &&
        !movement.productName.toLowerCase().includes(term) &&
        !(movement.reference ?? "").toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [movements, typeFilter, query]);

  const stats = useMemo(() => {
    return movements.reduce(
      (acc, movement) => {
        if (movement.type === "entrada") {
          acc.inUnits += movement.quantity;
          acc.inValue += movement.quantity * movement.unitCostCents;
        }
        if (movement.type === "salida") acc.outUnits += movement.quantity;
        if (movement.type === "venta") acc.soldUnits += movement.quantity;
        return acc;
      },
      { inUnits: 0, inValue: 0, outUnits: 0, soldUnits: 0 },
    );
  }, [movements]);

  function openModal(preset?: string) {
    setType(preset ?? "entrada");
    setProductId(products[0] ? String(products[0].id) : "");
    setQuantity("1");
    setUnitCost("");
    setReference("");
    setNote("");
    setError(null);
    setOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!productId) {
      setError("Selecciona un producto.");
      return;
    }
    setSaving(true);
    setError(null);

    const snapshot = movements;
    const optimistic: MovementRow = {
      id: -Date.now(),
      productId: Number(productId),
      productName: selectedProduct?.name ?? "",
      type,
      quantity: Number(quantity || 0),
      unitCostCents: unitCost
        ? Math.round(Number(unitCost) * 100)
        : (selectedProduct?.costCents ?? 0),
      reference: reference || null,
      note: note || null,
      createdAt: new Date().toISOString(),
    };
    setMovements((prev) => [optimistic, ...prev]);
    setOpen(false);

    try {
      const response = await fetch("/api/movements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          type,
          quantity,
          unitCost,
          reference,
          note,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMovements(snapshot);
        setError(data.error ?? "No se pudo registrar el movimiento.");
        setOpen(true);
        push(data.error ?? "No se pudo registrar el movimiento.", "error");
        return;
      }
      setMovements((prev) =>
        prev.map((item) => (item.id === optimistic.id ? (data as MovementRow) : item)),
      );
      push("Movimiento registrado y existencia actualizada.");
      router.refresh();
    } catch {
      setMovements(snapshot);
      setOpen(true);
      setError("Error de conexión.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    const snapshot = movements;
    setMovements((prev) => prev.filter((item) => item.id !== pendingDelete.id));
    try {
      const response = await fetch(`/api/movements/${pendingDelete.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json();
        setMovements(snapshot);
        push(data.error ?? "No se pudo revertir el movimiento.", "error");
      } else {
        push("Movimiento revertido correctamente.");
        router.refresh();
      }
    } catch {
      setMovements(snapshot);
      push("Error de conexión.", "error");
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Movimientos de almacén"
        description="Registra entradas de mercancía, salidas por merma y ajustes de inventario físico."
        actions={
          <>
            <Button variant="outline" onClick={() => openModal("salida")}>
              Registrar salida
            </Button>
            <Button onClick={() => openModal("entrada")}>+ Entrada de mercancía</Button>
          </>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Unidades recibidas", value: formatNumber(stats.inUnits) },
          { label: "Inversión en entradas", value: formatMoney(stats.inValue, currency) },
          { label: "Unidades por merma", value: formatNumber(stats.outUnits) },
          { label: "Unidades vendidas", value: formatNumber(stats.soldUnits) },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">
              {stat.label}
            </p>
            <p className="mt-1.5 text-xl font-semibold text-slate-900">{stat.value}</p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-4">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por producto o referencia…"
            className="min-w-[200px] flex-1"
          />
          <Select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            className="w-auto min-w-[150px]"
          >
            <option value="">Todos los movimientos</option>
            <option value="entrada">Entradas</option>
            <option value="salida">Salidas</option>
            <option value="ajuste">Ajustes</option>
            <option value="venta">Ventas</option>
          </Select>
        </div>

        {visible.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon="🔄"
              title={
                movements.length === 0
                  ? "Sin movimientos registrados"
                  : "Nada coincide con el filtro"
              }
              description={
                movements.length === 0
                  ? "Cada entrada, salida o ajuste que registres quedará documentado aquí con su costo."
                  : "Cambia el tipo de movimiento o limpia la búsqueda."
              }
              action={
                movements.length === 0 ? (
                  <Button onClick={() => openModal("entrada")}>
                    + Registrar entrada
                  </Button>
                ) : null
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Fecha</th>
                  <th className="px-4 py-2.5 font-medium">Producto</th>
                  <th className="px-4 py-2.5 font-medium">Tipo</th>
                  <th className="px-4 py-2.5 text-right font-medium">Cantidad</th>
                  <th className="px-4 py-2.5 text-right font-medium">Costo unit.</th>
                  <th className="px-4 py-2.5 font-medium">Referencia</th>
                  <th className="px-4 py-2.5 text-right font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {visible.map((movement) => {
                  const meta = TYPE_META[movement.type] ?? TYPE_META.ajuste;
                  return (
                    <tr
                      key={movement.id}
                      className={`transition hover:bg-slate-50 ${movement.id < 0 ? "opacity-60" : ""}`}
                    >
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(movement.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-slate-800">
                        {movement.productName}
                        {movement.note ? (
                          <p className="text-[11px] text-slate-500">{movement.note}</p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-900">
                        {meta.sign}
                        {movement.quantity}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700">
                        {formatMoney(movement.unitCostCents, currency)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {movement.reference ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {movement.type === "venta" ? (
                          <span className="text-[11px] text-slate-500">
                            Desde ventas
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => setPendingDelete(movement)}
                          >
                            Revertir
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Nuevo movimiento de almacén"
        description="La existencia del producto se actualiza al guardar."
      >
        <form onSubmit={submit} className="space-y-4">
          {error ? (
            <div className="rounded-lg border border-rose-500/30 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}

          <Field label="Producto">
            <Select
              value={productId}
              onChange={(event) => setProductId(event.target.value)}
              required
            >
              <option value="">Selecciona un producto…</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} · {product.stock} {product.unit}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Tipo">
              <Select value={type} onChange={(event) => setType(event.target.value)}>
                <option value="entrada">Entrada (compra)</option>
                <option value="salida">Salida (merma)</option>
                <option value="ajuste">Ajuste (fijar existencia)</option>
              </Select>
            </Field>
            <Field
              label={type === "ajuste" ? "Existencia real" : "Cantidad"}
              hint={
                selectedProduct
                  ? `Actual: ${selectedProduct.stock} ${selectedProduct.unit}`
                  : undefined
              }
            >
              <Input
                type="number"
                min="0"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                required
              />
            </Field>
            <Field
              label="Costo unitario"
              hint={
                type === "entrada" ? "Actualiza el costo del producto" : "Solo informativo"
              }
            >
              <Input
                type="number"
                step={pasoMoneda(currency)}
                min="0"
                value={unitCost}
                onChange={(event) => setUnitCost(event.target.value)}
                placeholder={
                  selectedProduct ? centsToInput(selectedProduct.costCents, currency) : "0.00"
                }
              />
            </Field>
          </div>

          <Field label="Referencia">
            <Input
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              placeholder="Factura 4821, conteo físico, etc."
            />
          </Field>

          <Field label="Nota">
            <Textarea
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Detalles del movimiento…"
            />
          </Field>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              Guardar movimiento
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Revertir movimiento"
        message={`Se eliminará el movimiento de "${pendingDelete?.productName ?? ""}" y la existencia volverá a su valor anterior.`}
        confirmLabel="Revertir"
        loading={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
