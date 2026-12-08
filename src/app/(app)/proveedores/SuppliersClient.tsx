"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  Textarea,
} from "@/components/ui";
import { useToast } from "@/components/toast";
import { formatMoney } from "@/lib/money";

type Row = {
  id: number;
  name: string;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  productCount: number;
  stockValue: number;
};

const EMPTY = {
  name: "",
  contactName: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
};

export function SuppliersClient({
  initialSuppliers,
  currency,
}: {
  initialSuppliers: Row[];
  currency: string;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [items, setItems] = useState<Row[]>(initialSuppliers);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [form, setForm] = useState({ ...EMPTY });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Row | null>(null);
  const [deleting, setDeleting] = useState(false);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (row) =>
        row.name.toLowerCase().includes(term) ||
        (row.contactName ?? "").toLowerCase().includes(term) ||
        (row.phone ?? "").includes(term),
    );
  }, [items, query]);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY });
    setError(null);
    setOpen(true);
  }

  function openEdit(row: Row) {
    setEditing(row);
    setForm({
      name: row.name,
      contactName: row.contactName ?? "",
      phone: row.phone ?? "",
      email: row.email ?? "",
      address: row.address ?? "",
      notes: row.notes ?? "",
    });
    setError(null);
    setOpen(true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    const snapshot = items;
    const optimistic: Row = {
      id: editing?.id ?? -Date.now(),
      name: form.name,
      contactName: form.contactName || null,
      phone: form.phone || null,
      email: form.email || null,
      address: form.address || null,
      notes: form.notes || null,
      productCount: editing?.productCount ?? 0,
      stockValue: editing?.stockValue ?? 0,
    };
    setItems((prev) =>
      editing
        ? prev.map((row) => (row.id === editing.id ? optimistic : row))
        : [...prev, optimistic].sort((a, b) => a.name.localeCompare(b.name)),
    );
    setOpen(false);

    try {
      const response = await fetch(
        editing ? `/api/suppliers/${editing.id}` : "/api/suppliers",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setItems(snapshot);
        setError(data.error ?? "No se pudo guardar el proveedor.");
        setOpen(true);
        push(data.error ?? "No se pudo guardar el proveedor.", "error");
        return;
      }
      setItems((prev) =>
        prev
          .map((row) =>
            row.id === optimistic.id ? { ...optimistic, id: data.id as number } : row,
          )
          .sort((a, b) => a.name.localeCompare(b.name)),
      );
      push(editing ? "Proveedor actualizado." : "Proveedor registrado.");
      router.refresh();
    } catch {
      setItems(snapshot);
      setOpen(true);
      setError("Error de conexión.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    const snapshot = items;
    setItems((prev) => prev.filter((row) => row.id !== pendingDelete.id));
    try {
      const response = await fetch(`/api/suppliers/${pendingDelete.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json();
        setItems(snapshot);
        push(data.error ?? "No se pudo eliminar.", "error");
      } else {
        push("Proveedor eliminado.");
        router.refresh();
      }
    } catch {
      setItems(snapshot);
      push("Error de conexión.", "error");
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  }

  const set = (patch: Partial<typeof EMPTY>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  return (
    <div>
      <PageHeader
        title="Proveedores"
        description="Guarda los datos de contacto de quienes te surten mercancía."
        actions={<Button onClick={openCreate}>+ Nuevo proveedor</Button>}
      />

      <div className="mb-4 max-w-sm">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar proveedor…"
        />
      </div>

      {visible.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            icon="🚚"
            title={
              items.length === 0 ? "Sin proveedores registrados" : "Sin coincidencias"
            }
            description={
              items.length === 0
                ? "Registra a tus proveedores para saber quién te surte cada producto y cuánto inviertes con cada uno."
                : "Prueba con otro nombre o número telefónico."
            }
            action={
              items.length === 0 ? (
                <Button onClick={openCreate}>+ Agregar proveedor</Button>
              ) : null
            }
          />
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((row) => (
            <Card
              key={row.id}
              className={`group p-4 transition hover:border-slate-400 ${row.id < 0 ? "opacity-60" : ""}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-sm font-semibold text-emerald-700">
                    {row.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{row.name}</p>
                    <p className="text-xs text-slate-500">
                      {row.contactName || "Sin contacto"}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1 opacity-0 transition group-hover:opacity-100">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(row)}>
                    Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setPendingDelete(row)}
                    className="text-rose-600"
                  >
                    Borrar
                  </Button>
                </div>
              </div>

              <ul className="mt-3 space-y-1 text-xs text-slate-500">
                {row.phone ? <li>📞 {row.phone}</li> : null}
                {row.email ? <li className="truncate">✉️ {row.email}</li> : null}
                {row.address ? <li className="truncate">📍 {row.address}</li> : null}
              </ul>

              <div className="mt-3 flex items-center gap-4 border-t border-slate-200 pt-3 text-xs">
                <div>
                  <p className="text-slate-500">Productos</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-800">
                    {row.productCount}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Inventario a costo</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-800">
                    {formatMoney(row.stockValue, currency)}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Editar proveedor" : "Nuevo proveedor"}
        width="max-w-xl"
      >
        <form onSubmit={submit} className="space-y-4">
          {error ? (
            <div className="rounded-lg border border-rose-500/30 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre del proveedor">
              <Input
                value={form.name}
                onChange={(event) => set({ name: event.target.value })}
                required
              />
            </Field>
            <Field label="Persona de contacto">
              <Input
                value={form.contactName}
                onChange={(event) => set({ contactName: event.target.value })}
              />
            </Field>
            <Field label="Teléfono">
              <Input
                value={form.phone}
                onChange={(event) => set({ phone: event.target.value })}
                placeholder="55 1234 5678"
              />
            </Field>
            <Field label="Correo">
              <Input
                type="email"
                value={form.email}
                onChange={(event) => set({ email: event.target.value })}
              />
            </Field>
          </div>
          <Field label="Dirección">
            <Input
              value={form.address}
              onChange={(event) => set({ address: event.target.value })}
            />
          </Field>
          <Field label="Notas">
            <Textarea
              rows={2}
              value={form.notes}
              onChange={(event) => set({ notes: event.target.value })}
              placeholder="Días de entrega, condiciones de pago…"
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Guardar cambios" : "Registrar proveedor"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Eliminar proveedor"
        message={`"${pendingDelete?.name ?? ""}" se eliminará de tu lista. Los productos asociados no se borrarán.`}
        loading={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
