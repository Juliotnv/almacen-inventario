"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
} from "@/components/ui";
import { useToast } from "@/components/toast";

export type Tarjeta = {
  id: number;
  label: string;
  holder: string | null;
  number: string;
  bank: string | null;
  phone: string | null;
  isDefault: boolean;
};

const VACIA = {
  label: "",
  holder: "",
  number: "",
  bank: "",
  phone: "",
  isDefault: false,
};

function agrupar(numero: string): string {
  return digitos(numero).replace(/(.{4})/g, "$1 ").trim();
}

function digitos(texto: string): string {
  return (texto ?? "").replace(/\D/g, "");
}

/** ¿Esta tarjeta tiene lo necesario para generar el QR de Transfermóvil? */
function sirveParaQr(tarjeta: Tarjeta): boolean {
  const movil = digitos(tarjeta.phone ?? "");
  const limpio = movil.length === 10 && movil.startsWith("53") ? movil.slice(2) : movil;
  return digitos(tarjeta.number).length === 16 && limpio.length === 8;
}

export function TarjetasClient({ iniciales }: { iniciales: Tarjeta[] }) {
  const router = useRouter();
  const { push } = useToast();
  const [tarjetas, setTarjetas] = useState<Tarjeta[]>(iniciales);
  const [abierto, setAbierto] = useState(false);
  const [editando, setEditando] = useState<Tarjeta | null>(null);
  const [form, setForm] = useState({ ...VACIA });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [porBorrar, setPorBorrar] = useState<Tarjeta | null>(null);
  const [borrando, setBorrando] = useState(false);

  const set = (patch: Partial<typeof VACIA>) =>
    setForm((previo) => ({ ...previo, ...patch }));

  function abrirNueva() {
    setEditando(null);
    setForm({ ...VACIA, isDefault: tarjetas.length === 0 });
    setError(null);
    setAbierto(true);
  }

  function abrirEditar(tarjeta: Tarjeta) {
    setEditando(tarjeta);
    setForm({
      label: tarjeta.label,
      holder: tarjeta.holder ?? "",
      number: tarjeta.number,
      bank: tarjeta.bank ?? "",
      phone: tarjeta.phone ?? "",
      isDefault: tarjeta.isDefault,
    });
    setError(null);
    setAbierto(true);
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault();
    setGuardando(true);
    setError(null);
    try {
      const respuesta = await fetch(
        editando ? `/api/tarjetas/${editando.id}` : "/api/tarjetas",
        {
          method: editando ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
      );
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        setError(datos.error ?? "No se pudo guardar la tarjeta.");
        return;
      }
      const guardada = datos as Tarjeta;
      setTarjetas((previo) => {
        const sinEsta = editando
          ? previo.filter((t) => t.id !== editando.id)
          : previo;
        const lista = [...sinEsta, guardada];
        return guardada.isDefault
          ? lista.map((t) => (t.id === guardada.id ? t : { ...t, isDefault: false }))
          : lista;
      });
      setAbierto(false);
      push(editando ? "Tarjeta actualizada." : "Tarjeta agregada.");
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setGuardando(false);
    }
  }

  async function confirmarBorrado() {
    if (!porBorrar) return;
    setBorrando(true);
    const copia = tarjetas;
    setTarjetas((previo) => previo.filter((t) => t.id !== porBorrar.id));
    try {
      const respuesta = await fetch(`/api/tarjetas/${porBorrar.id}`, {
        method: "DELETE",
      });
      if (!respuesta.ok) {
        setTarjetas(copia);
        push("No se pudo eliminar la tarjeta.", "error");
      } else {
        push("Tarjeta eliminada.");
        router.refresh();
      }
    } catch {
      setTarjetas(copia);
      push("No se pudo conectar con el servidor.", "error");
    } finally {
      setBorrando(false);
      setPorBorrar(null);
    }
  }

  return (
    <Card className="p-5 lg:col-span-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Tarjetas para cobrar por transferencia
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Al vender podrás mostrar un código QR que el cliente escanea con
            Transfermóvil: se rellenan solos la tarjeta y el móvil a confirmar.
            El importe lo teclea él.
          </p>
        </div>
        <Button onClick={abrirNueva}>+ Agregar tarjeta</Button>
      </div>

      <div className="mt-4">
        {tarjetas.length === 0 ? (
          <EmptyState
            icon="💳"
            title="Aún no tienes tarjetas guardadas"
            description="Agrega la tarjeta donde quieres recibir las transferencias de tus clientes."
            action={<Button onClick={abrirNueva}>+ Agregar mi tarjeta</Button>}
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {tarjetas.map((tarjeta) => (
              <li
                key={tarjeta.id}
                className="group rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {tarjeta.label}
                    </p>
                    {tarjeta.bank ? (
                      <p className="text-[11px] text-slate-500">{tarjeta.bank}</p>
                    ) : null}
                  </div>
                  {tarjeta.isDefault ? (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      Principal
                    </span>
                  ) : null}
                </div>

                <code className="mt-3 block font-mono text-base font-semibold tracking-wide text-slate-900">
                  {agrupar(tarjeta.number)}
                </code>

                {!sirveParaQr(tarjeta) ? (
                  <p className="mt-1.5 rounded-lg bg-amber-50 px-2 py-1.5 text-[11px] leading-relaxed text-amber-800 ring-1 ring-inset ring-amber-200">
                    ⚠️ No genera código QR:{" "}
                    {digitos(tarjeta.number).length !== 16
                      ? "el número debe tener 16 dígitos."
                      : "falta el móvil de 8 dígitos."}
                  </p>
                ) : null}
                {tarjeta.holder ? (
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {tarjeta.holder}
                  </p>
                ) : null}

                <div className="mt-3 flex gap-1.5 border-t border-slate-200 pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => abrirEditar(tarjeta)}
                  >
                    Editar
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => setPorBorrar(tarjeta)}
                  >
                    Borrar
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Modal
        open={abierto}
        onClose={() => setAbierto(false)}
        title={editando ? "Editar tarjeta" : "Agregar tarjeta"}
        description="Estos datos solo se usan para generar el código QR de cobro."
      >
        <form onSubmit={guardar} className="space-y-4">
          {error ? (
            <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}

          <Field
            label="Número de la tarjeta"
            hint="Los 16 dígitos, sin espacios. Transfermóvil no acepta otro largo."
          >
            <Input
              value={form.number}
              onChange={(evento) => set({ number: evento.target.value })}
              placeholder="9204129812345678"
              inputMode="numeric"
              required
            />
          </Field>

          <Field
            label="Móvil asociado a la tarjeta"
            hint="8 dígitos, sin el +53. Es el «Móvil a confirmar» que pide Transfermóvil."
          >
            <Input
              value={form.phone}
              onChange={(evento) => set({ phone: evento.target.value })}
              placeholder="53123456"
              inputMode="numeric"
              required
            />
          </Field>

          <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs leading-relaxed text-sky-800">
            Con estos dos datos se genera el código QR que el cliente escanea
            con <strong>Transfermóvil</strong>. Si falta alguno o el largo no
            cuadra, el código no funcionará.
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre para identificarla">
              <Input
                value={form.label}
                onChange={(evento) => set({ label: evento.target.value })}
                placeholder="Tarjeta principal"
              />
            </Field>
            <Field label="A nombre de">
              <Input
                value={form.holder}
                onChange={(evento) => set({ holder: evento.target.value })}
                placeholder="Carlos Pérez"
              />
            </Field>
            <Field label="Banco">
              <Input
                value={form.bank}
                onChange={(evento) => set({ bank: evento.target.value })}
                placeholder="BPA, BANDEC, Metropolitano…"
              />
            </Field>

          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(evento) => set({ isDefault: evento.target.checked })}
              className="mt-0.5 h-4 w-4 accent-emerald-600"
            />
            <span className="text-xs leading-relaxed text-slate-500">
              <span className="font-medium text-slate-900">Usar como principal</span>
              <br />
              Será la que aparezca por defecto al cobrar por transferencia.
            </span>
          </label>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAbierto(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={guardando}>
              {editando ? "Guardar cambios" : "Agregar tarjeta"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={porBorrar !== null}
        title="Eliminar tarjeta"
        message={`Se eliminará "${porBorrar?.label ?? ""}". Ya no podrás generar códigos QR con ella.`}
        loading={borrando}
        onCancel={() => setPorBorrar(null)}
        onConfirm={confirmarBorrado}
      />
    </Card>
  );
}
