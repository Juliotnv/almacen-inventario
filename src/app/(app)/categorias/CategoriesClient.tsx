"use client";

import { useState, type FormEvent } from "react";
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
import { CATEGORY_COLORS, COLOR_DOTS } from "@/lib/types";

type Row = {
  id: number;
  name: string;
  description: string | null;
  color: string;
  productCount: number;
  stockValue: number;
};

export function CategoriesClient({
  initialCategories,
  currency,
}: {
  initialCategories: Row[];
  currency: string;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [items, setItems] = useState<Row[]>(initialCategories);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState<string>("emerald");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Row | null>(null);
  const [deleting, setDeleting] = useState(false);

  function openCreate() {
    setEditing(null);
    setName("");
    setDescription("");
    setColor("emerald");
    setError(null);
    setOpen(true);
  }

  function openEdit(row: Row) {
    setEditing(row);
    setName(row.name);
    setDescription(row.description ?? "");
    setColor(row.color);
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
      name,
      description: description || null,
      color,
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
        editing ? `/api/categories/${editing.id}` : "/api/categories",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, description, color }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setItems(snapshot);
        setError(data.error ?? "No se pudo guardar.");
        setOpen(true);
        push(data.error ?? "No se pudo guardar.", "error");
        return;
      }
      setItems((prev) =>
        prev
          .map((row) =>
            row.id === optimistic.id
              ? { ...optimistic, id: data.id as number }
              : row,
          )
          .sort((a, b) => a.name.localeCompare(b.name)),
      );
      push(editing ? "Categoría actualizada." : "Categoría creada.");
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
      const response = await fetch(`/api/categories/${pendingDelete.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json();
        setItems(snapshot);
        push(data.error ?? "No se pudo eliminar.", "error");
      } else {
        push("Categoría eliminada.");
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

  return (
    <div>
      <PageHeader
        title="Categorías"
        description="Agrupa tus productos para analizar mejor tus ventas y ganancias por línea."
        actions={<Button onClick={openCreate}>+ Nueva categoría</Button>}
      />

      {items.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            icon="🏷️"
            title="Aún no tienes categorías"
            description="Crea categorías como Abarrotes, Bebidas o Limpieza para organizar tu almacén."
            action={<Button onClick={openCreate}>+ Crear categoría</Button>}
          />
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((row) => (
            <Card
              key={row.id}
              className={`group p-4 transition hover:border-slate-400 ${row.id < 0 ? "opacity-60" : ""}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span
                    className="mt-1 h-8 w-1.5 shrink-0 rounded-full"
                    style={{ background: COLOR_DOTS[row.color] ?? "#64748b" }}
                  />
                  <div>
                    <p className="font-medium text-slate-900">{row.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {row.description || "Sin descripción"}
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
              <div className="mt-4 flex items-center gap-4 border-t border-slate-200 pt-3 text-xs">
                <div>
                  <p className="text-slate-500">Productos</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-800">
                    {row.productCount}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Valor a costo</p>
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
        title={editing ? "Editar categoría" : "Nueva categoría"}
      >
        <form onSubmit={submit} className="space-y-4">
          {error ? (
            <div className="rounded-lg border border-rose-500/30 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}
          <Field label="Nombre">
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Abarrotes"
              required
            />
          </Field>
          <Field label="Descripción">
            <Textarea
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Qué productos incluye esta categoría"
            />
          </Field>
          <Field label="Color de identificación">
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLORS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setColor(option)}
                  className={`h-8 w-8 rounded-lg ring-2 transition ${
                    color === option ? "ring-white/70" : "ring-transparent"
                  }`}
                  style={{ background: COLOR_DOTS[option] }}
                  aria-label={option}
                />
              ))}
            </div>
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Guardar cambios" : "Crear categoría"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Eliminar categoría"
        message={`Los ${pendingDelete?.productCount ?? 0} productos de "${pendingDelete?.name ?? ""}" quedarán sin categoría, pero no se borrarán.`}
        loading={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
