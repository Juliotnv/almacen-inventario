"use client";

import Image from "next/image";
import { useMemo, useState, type FormEvent } from "react";
import { SubirFoto } from "@/components/SubirFoto";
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
  formatMoney,
  formatNumber,
  marginPercent,
  pasoMoneda,
  usaCentavos,
} from "@/lib/money";
import { COLOR_CLASSES, COLOR_DOTS, type ProductRow } from "@/lib/types";

type Option = { id: number; name: string };

type FormState = {
  id: number | null;
  sku: string;
  name: string;
  description: string;
  categoryId: string;
  supplierId: string;
  unit: string;
  cost: string;
  price: string;
  stock: string;
  minStock: string;
  location: string;
  image: string | null;
  active: boolean;
};

const EMPTY: FormState = {
  id: null,
  sku: "",
  name: "",
  description: "",
  categoryId: "",
  supplierId: "",
  unit: "pieza",
  cost: "0",
  price: "0",
  stock: "0",
  minStock: "0",
  location: "",
  image: null,
  active: true,
};

const UNITS = ["pieza", "bolsa", "botella", "caja", "paquete", "lata", "kg", "litro", "rollo", "cartón", "envase", "frasco"];

export function ProductsClient({
  initialProducts,
  categories,
  suppliers,
  currency,
}: {
  initialProducts: ProductRow[];
  categories: { id: number; name: string; color: string }[];
  suppliers: Option[];
  currency: string;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [products, setProducts] = useState<ProductRow[]>(initialProducts);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [stockFilter, setStockFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ProductRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return products.filter((product) => {
      if (
        term &&
        !product.name.toLowerCase().includes(term) &&
        !product.sku.toLowerCase().includes(term) &&
        !(product.categoryName ?? "").toLowerCase().includes(term)
      ) {
        return false;
      }
      if (categoryFilter && String(product.categoryId ?? "") !== categoryFilter) {
        return false;
      }
      if (stockFilter === "low" && !(product.stock <= product.minStock)) return false;
      if (stockFilter === "out" && product.stock > 0) return false;
      if (stockFilter === "ok" && product.stock <= product.minStock) return false;
      return true;
    });
  }, [products, query, categoryFilter, stockFilter]);

  /**
   * Los totales se calculan sobre lo que se está viendo en pantalla.
   * Así, si filtras por "Abarrotes", el valor a costo es SOLO el de
   * abarrotes, no el del almacén completo.
   */
  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, product) => {
        acc.cost += product.stock * product.costCents;
        acc.retail += product.stock * product.priceCents;
        acc.units += product.stock;
        if (product.stock <= 0) acc.out += 1;
        else if (product.stock <= product.minStock) acc.low += 1;
        return acc;
      },
      { cost: 0, retail: 0, units: 0, low: 0, out: 0 },
    );
  }, [filtered]);

  /** Contadores del almacén completo, para los filtros de existencia. */
  const conteoGlobal = useMemo(() => {
    let low = 0;
    let out = 0;
    for (const product of products) {
      if (product.stock <= 0) out += 1;
      else if (product.stock <= product.minStock) low += 1;
    }
    return { low, out };
  }, [products]);

  const hayFiltro = Boolean(query.trim() || categoryFilter || stockFilter);

  /** Texto que describe el filtro puesto, para avisar al usuario. */
  const nombreFiltro = useMemo(() => {
    const partes: string[] = [];
    if (categoryFilter) {
      const cat = categories.find((c) => String(c.id) === categoryFilter);
      if (cat) partes.push(cat.name);
    }
    if (stockFilter === "low") partes.push("bajo mínimo");
    if (stockFilter === "out") partes.push("agotados");
    if (stockFilter === "ok") partes.push("con existencia sana");
    if (query.trim()) partes.push(`"${query.trim()}"`);
    return partes.length > 0 ? partes.join(" · ") : "una selección";
  }, [categoryFilter, stockFilter, query, categories]);

  function limpiarFiltros() {
    setQuery("");
    setCategoryFilter("");
    setStockFilter("");
  }

  /** Valor del inventario separado por categoría. */
  const porCategoria = useMemo(() => {
    const mapa = new Map<
      string,
      { nombre: string; color: string; productos: number; unidades: number; costo: number; venta: number }
    >();
    for (const product of products) {
      const clave = product.categoryName ?? "Sin categoría";
      const fila =
        mapa.get(clave) ??
        {
          nombre: clave,
          color: product.categoryColor ?? "slate",
          productos: 0,
          unidades: 0,
          costo: 0,
          venta: 0,
        };
      fila.productos += 1;
      fila.unidades += product.stock;
      fila.costo += product.stock * product.costCents;
      fila.venta += product.stock * product.priceCents;
      mapa.set(clave, fila);
    }
    return [...mapa.values()].sort((a, b) => b.costo - a.costo);
  }, [products]);

  function openCreate() {
    const cero = usaCentavos(currency) ? "0.00" : "0";
    setForm({ ...EMPTY, cost: cero, price: cero });
    setError(null);
    setModalOpen(true);
  }

  function openEdit(product: ProductRow) {
    setForm({
      id: product.id,
      sku: product.sku,
      name: product.name,
      description: product.description ?? "",
      categoryId: product.categoryId ? String(product.categoryId) : "",
      supplierId: product.supplierId ? String(product.supplierId) : "",
      unit: product.unit,
      cost: centsToInput(product.costCents, currency),
      price: centsToInput(product.priceCents, currency),
      stock: String(product.stock),
      minStock: String(product.minStock),
      location: product.location ?? "",
      image: product.image,
      active: product.active,
    });
    setError(null);
    setModalOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    const isEdit = form.id !== null;
    const snapshot = products;
    const category = categories.find((c) => String(c.id) === form.categoryId);
    const supplier = suppliers.find((s) => String(s.id) === form.supplierId);

    const optimistic: ProductRow = {
      id: form.id ?? -Date.now(),
      sku: form.sku.toUpperCase(),
      name: form.name,
      description: form.description || null,
      categoryId: category?.id ?? null,
      categoryName: category?.name ?? null,
      categoryColor: category?.color ?? null,
      supplierId: supplier?.id ?? null,
      supplierName: supplier?.name ?? null,
      unit: form.unit,
      costCents: Math.round(Number(form.cost || 0) * 100),
      priceCents: Math.round(Number(form.price || 0) * 100),
      stock: Number(form.stock || 0),
      minStock: Number(form.minStock || 0),
      location: form.location || null,
      image: form.image,
      active: form.active,
    };

    setProducts((prev) =>
      isEdit
        ? prev.map((p) => (p.id === optimistic.id ? optimistic : p))
        : [...prev, optimistic].sort((a, b) => a.name.localeCompare(b.name)),
    );
    setModalOpen(false);

    try {
      const response = await fetch(
        isEdit ? `/api/products/${form.id}` : "/api/products",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sku: form.sku,
            name: form.name,
            description: form.description,
            categoryId: form.categoryId || null,
            supplierId: form.supplierId || null,
            unit: form.unit,
            cost: form.cost,
            price: form.price,
            stock: form.stock,
            minStock: form.minStock,
            location: form.location,
            image: form.image,
            active: form.active,
          }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setProducts(snapshot);
        setError(data.error ?? "No se pudo guardar el producto.");
        setModalOpen(true);
        push(data.error ?? "No se pudo guardar el producto.", "error");
        return;
      }
      setProducts((prev) =>
        prev
          .map((p) => (p.id === optimistic.id ? (data as ProductRow) : p))
          .sort((a, b) => a.name.localeCompare(b.name)),
      );
      push(isEdit ? "Producto actualizado." : "Producto creado correctamente.");
      router.refresh();
    } catch {
      setProducts(snapshot);
      setModalOpen(true);
      setError("Error de conexión. Intenta de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    const snapshot = products;
    setProducts((prev) => prev.filter((p) => p.id !== pendingDelete.id));
    try {
      const response = await fetch(`/api/products/${pendingDelete.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json();
        setProducts(snapshot);
        push(data.error ?? "No se pudo eliminar el producto.", "error");
      } else {
        push("Producto eliminado.");
        router.refresh();
      }
    } catch {
      setProducts(snapshot);
      push("Error de conexión al eliminar.", "error");
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  }

  const set = (patch: Partial<FormState>) => setForm((prev) => ({ ...prev, ...patch }));

  return (
    <div>
      <PageHeader
        title="Productos del almacén"
        description="Registra cada artículo con su costo, precio de venta y existencia mínima."
        actions={<Button onClick={openCreate}>+ Nuevo producto</Button>}
      />

      {hayFiltro ? (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5">
          <span className="text-sm">🔎</span>
          <p className="min-w-0 flex-1 text-xs text-sky-800">
            Estás viendo <strong>{nombreFiltro}</strong>. Los números de abajo son
            solo de esta selección.
          </p>
          <button
            onClick={limpiarFiltros}
            className="shrink-0 text-xs font-medium text-sky-700 underline-offset-2 hover:underline"
          >
            Ver todo el almacén
          </button>
        </div>
      ) : null}

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Artículos", value: formatNumber(filtered.length), tone: "text-slate-900" },
          { label: "Unidades", value: formatNumber(totals.units), tone: "text-slate-900" },
          { label: "Inversión (a costo)", value: formatMoney(totals.cost, currency), tone: "text-sky-700" },
          { label: "Ganancia potencial", value: formatMoney(totals.retail - totals.cost, currency), tone: "text-emerald-700" },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">
              {stat.label}
              {hayFiltro ? (
                <span className="ml-1 text-sky-600">· {nombreFiltro}</span>
              ) : null}
            </p>
            <p className={`mt-1.5 text-xl font-semibold ${stat.tone}`}>{stat.value}</p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-4">
          <div className="relative min-w-[200px] flex-1">
            <svg
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por nombre, SKU o categoría…"
              className="pl-9"
            />
          </div>
          <Select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="w-auto min-w-[150px]"
          >
            <option value="">Todas las categorías</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
          <Select
            value={stockFilter}
            onChange={(event) => setStockFilter(event.target.value)}
            className="w-auto min-w-[140px]"
          >
            <option value="">Toda la existencia</option>
            <option value="ok">Con existencia sana</option>
            <option value="low">Bajo mínimo ({conteoGlobal.low})</option>
            <option value="out">Agotados ({conteoGlobal.out})</option>
          </Select>
        </div>

        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={products.length === 0 ? "📦" : "🔍"}
              title={
                products.length === 0
                  ? "Tu almacén está vacío"
                  : "Sin resultados para tu búsqueda"
              }
              description={
                products.length === 0
                  ? "Agrega tu primer producto con su costo y precio de venta para empezar a controlar existencias y ganancias."
                  : "Prueba con otro término o cambia los filtros aplicados."
              }
              action={
                products.length === 0 ? (
                  <Button onClick={openCreate}>+ Agregar producto</Button>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setQuery("");
                      setCategoryFilter("");
                      setStockFilter("");
                    }}
                  >
                    Limpiar filtros
                  </Button>
                )
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-sm">
              <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Producto</th>
                  <th className="px-4 py-2.5 font-medium">Categoría</th>
                  <th className="px-4 py-2.5 text-right font-medium">Costo</th>
                  <th className="px-4 py-2.5 text-right font-medium">Precio</th>
                  <th className="px-4 py-2.5 text-right font-medium">Margen</th>
                  <th className="px-4 py-2.5 text-right font-medium">Existencia</th>
                  <th className="px-4 py-2.5 text-right font-medium">Valor</th>
                  <th className="px-4 py-2.5 text-right font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((product) => {
                  const low = product.stock <= product.minStock;
                  const out = product.stock <= 0;
                  return (
                    <tr
                      key={product.id}
                      className={`transition hover:bg-slate-50 ${product.id < 0 ? "opacity-60" : ""}`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {product.image ? (
                            <Image
                              src={`/api/imagenes/${product.image}`}
                              alt={product.name}
                              width={36}
                              height={36}
                              unoptimized
                              className="h-9 w-9 shrink-0 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-xs font-semibold text-slate-700">
                              {product.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900">
                              {product.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {product.sku}
                              {product.location ? ` · ${product.location}` : ""}
                              {!product.active ? " · inactivo" : ""}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {product.categoryName ? (
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] ring-1 ring-inset ${
                              COLOR_CLASSES[product.categoryColor ?? "slate"] ??
                              COLOR_CLASSES.slate
                            }`}
                          >
                            {product.categoryName}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-500">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700">
                        {formatMoney(product.costCents, currency)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-900">
                        {formatMoney(product.priceCents, currency)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="text-emerald-600">
                          {marginPercent(product.priceCents, product.costCents).toFixed(0)}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Badge tone={out ? "rose" : low ? "amber" : "emerald"}>
                          {product.stock} {product.unit}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700">
                        {formatMoney(product.stock * product.costCents, currency)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEdit(product)}
                          >
                            Editar
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => setPendingDelete(product)}
                          >
                            Borrar
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {porCategoria.length > 0 ? (
        <Card className="mt-4 p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Valor del almacén por categoría
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Cuánto dinero tienes invertido en cada tipo de mercancía.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead className="text-left text-[11px] uppercase tracking-wider text-slate-500">
                <tr className="border-b border-slate-200">
                  <th className="pb-2 font-medium">Categoría</th>
                  <th className="pb-2 text-right font-medium">Productos</th>
                  <th className="pb-2 text-right font-medium">Unidades</th>
                  <th className="pb-2 text-right font-medium">Valor a costo</th>
                  <th className="pb-2 text-right font-medium">Ganancia potencial</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {porCategoria.map((fila) => (
                  <tr
                    key={fila.nombre}
                    className="cursor-pointer transition hover:bg-slate-50"
                    onClick={() => {
                      const cat = categories.find((c) => c.name === fila.nombre);
                      setCategoryFilter(cat ? String(cat.id) : "");
                      setStockFilter("");
                      setQuery("");
                    }}
                    title="Toca para ver solo esta categoría"
                  >
                    <td className="py-2.5">
                      <span className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ background: COLOR_DOTS[fila.color] ?? "#64748b" }}
                        />
                        <span className="font-medium text-slate-800">
                          {fila.nombre}
                        </span>
                      </span>
                    </td>
                    <td className="py-2.5 text-right text-slate-700">
                      {formatNumber(fila.productos)}
                    </td>
                    <td className="py-2.5 text-right text-slate-700">
                      {formatNumber(fila.unidades)}
                    </td>
                    <td className="py-2.5 text-right font-semibold text-sky-700">
                      {formatMoney(fila.costo, currency)}
                    </td>
                    <td className="py-2.5 text-right text-emerald-700">
                      {formatMoney(fila.venta - fila.costo, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-300 font-semibold text-slate-900">
                  <td className="pt-2.5">Todo el almacén</td>
                  <td className="pt-2.5 text-right">
                    {formatNumber(products.length)}
                  </td>
                  <td className="pt-2.5 text-right">
                    {formatNumber(
                      porCategoria.reduce((s, f) => s + f.unidades, 0),
                    )}
                  </td>
                  <td className="pt-2.5 text-right text-sky-700">
                    {formatMoney(
                      porCategoria.reduce((s, f) => s + f.costo, 0),
                      currency,
                    )}
                  </td>
                  <td className="pt-2.5 text-right text-emerald-700">
                    {formatMoney(
                      porCategoria.reduce((s, f) => s + f.venta - f.costo, 0),
                      currency,
                    )}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>
      ) : null}


      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? "Editar producto" : "Nuevo producto"}
        description="El margen se calcula automáticamente con el costo y el precio de venta."
        width="max-w-2xl"
      >
        <form onSubmit={submit} className="space-y-4">
          {error ? (
            <div className="rounded-lg border border-rose-500/30 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Código / SKU">
              <Input
                value={form.sku}
                onChange={(event) => set({ sku: event.target.value })}
                placeholder="ABA-010"
                required
              />
            </Field>
            <Field label="Nombre del producto" className="sm:col-span-2">
              <Input
                value={form.name}
                onChange={(event) => set({ name: event.target.value })}
                placeholder="Arroz Súper Extra 1 kg"
                required
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Categoría">
              <Select
                value={form.categoryId}
                onChange={(event) => set({ categoryId: event.target.value })}
              >
                <option value="">Sin categoría</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Proveedor">
              <Select
                value={form.supplierId}
                onChange={(event) => set({ supplierId: event.target.value })}
              >
                <option value="">Sin proveedor</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Unidad de medida">
              <Select value={form.unit} onChange={(event) => set({ unit: event.target.value })}>
                {UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <Field label="Precio costo">
              <Input
                type="number"
                step={pasoMoneda(currency)}
                min="0"
                value={form.cost}
                onChange={(event) => set({ cost: event.target.value })}
                required
              />
            </Field>
            <Field label="Precio de venta">
              <Input
                type="number"
                step={pasoMoneda(currency)}
                min="0"
                value={form.price}
                onChange={(event) => set({ price: event.target.value })}
                required
              />
            </Field>
            <Field label="Existencia">
              <Input
                type="number"
                min="0"
                value={form.stock}
                onChange={(event) => set({ stock: event.target.value })}
                required
              />
            </Field>
            <Field label="Existencia mínima">
              <Input
                type="number"
                min="0"
                value={form.minStock}
                onChange={(event) => set({ minStock: event.target.value })}
                required
              />
            </Field>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
            Ganancia por unidad:{" "}
            <span className="font-semibold text-emerald-600">
              {formatMoney(
                Math.round((Number(form.price || 0) - Number(form.cost || 0)) * 100),
                currency,
              )}
            </span>{" "}
            · Margen{" "}
            <span className="font-semibold text-emerald-600">
              {marginPercent(
                Math.round(Number(form.price || 0) * 100),
                Math.round(Number(form.cost || 0) * 100),
              ).toFixed(1)}
              %
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ubicación en el almacén">
              <Input
                value={form.location}
                onChange={(event) => set({ location: event.target.value })}
                placeholder="Pasillo A, anaquel 2"
              />
            </Field>
            <Field label="Estado">
              <Select
                value={form.active ? "1" : "0"}
                onChange={(event) => set({ active: event.target.value === "1" })}
              >
                <option value="1">Activo (se puede vender)</option>
                <option value="0">Inactivo</option>
              </Select>
            </Field>
          </div>

          <SubirFoto
            valor={form.image}
            onCambio={(nombre) => set({ image: nombre })}
            etiqueta="Foto del producto (opcional)"
            ayuda="Ayuda a reconocerlo en el catálogo que ven tus clientes."
          />

          <Field label="Notas">
            <Textarea
              rows={2}
              value={form.description}
              onChange={(event) => set({ description: event.target.value })}
              placeholder="Detalles del producto, presentación, observaciones…"
            />
          </Field>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {form.id ? "Guardar cambios" : "Crear producto"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Eliminar producto"
        message={`¿Seguro que quieres eliminar "${pendingDelete?.name ?? ""}"? Se conservará el historial de ventas, pero el producto dejará de estar disponible en el almacén.`}
        loading={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
