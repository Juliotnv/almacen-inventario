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
import { formatDate } from "@/lib/money";

export type Trabajador = {
  id: number;
  name: string;
  role: string;
  active: boolean;
  createdAt: string;
};

export function TrabajadoresClient({
  iniciales,
  esAdmin = false,
}: {
  iniciales: Trabajador[];
  esAdmin?: boolean;
}) {
  const router = useRouter();
  const { push } = useToast();
  const [lista, setLista] = useState<Trabajador[]>(iniciales);
  const [abierto, setAbierto] = useState(false);
  const [editando, setEditando] = useState<Trabajador | null>(null);
  const [nombre, setNombre] = useState("");
  const [clave, setClave] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [porBorrar, setPorBorrar] = useState<Trabajador | null>(null);
  const [borrando, setBorrando] = useState(false);

  function abrirNuevo() {
    setEditando(null);
    setNombre("");
    setClave("");
    setError(null);
    setAbierto(true);
  }

  function abrirEditar(trabajador: Trabajador) {
    setEditando(trabajador);
    setNombre(trabajador.name);
    setClave("");
    setError(null);
    setAbierto(true);
  }

  async function guardar(evento: FormEvent) {
    evento.preventDefault();
    if (editando?.role === "jefe" && !clave) {
      setError("Escribe la contraseña nueva.");
      return;
    }
    setGuardando(true);
    setError(null);
    try {
      const cuerpo: Record<string, unknown> = {};
      // Al dueño solo se le cambia la contraseña, no el nombre.
      if (editando?.role !== "jefe" && nombre.trim()) cuerpo.name = nombre.trim();
      if (clave) cuerpo.password = clave;

      const respuesta = await fetch(
        editando ? `/api/trabajadores/${editando.id}` : "/api/trabajadores",
        {
          method: editando ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cuerpo),
        },
      );
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        setError(datos.error ?? "No se pudo guardar.");
        return;
      }
      const guardado = datos as Trabajador;
      setLista((previo) =>
        editando
          ? previo.map((t) => (t.id === guardado.id ? guardado : t))
          : [...previo, guardado].sort((a, b) => a.name.localeCompare(b.name)),
      );
      setAbierto(false);
      push(
        editando
          ? "Datos del vendedor actualizados."
          : `${guardado.name} ya puede entrar con su contraseña.`,
      );
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstado(trabajador: Trabajador) {
    const copia = lista;
    setLista((previo) =>
      previo.map((t) =>
        t.id === trabajador.id ? { ...t, active: !t.active } : t,
      ),
    );
    try {
      const respuesta = await fetch(`/api/trabajadores/${trabajador.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !trabajador.active }),
      });
      if (!respuesta.ok) {
        setLista(copia);
        push("No se pudo cambiar el estado.", "error");
      } else {
        push(
          trabajador.active
            ? `${trabajador.name} ya no puede entrar.`
            : `${trabajador.name} puede entrar de nuevo.`,
        );
        router.refresh();
      }
    } catch {
      setLista(copia);
      push("No se pudo conectar con el servidor.", "error");
    }
  }

  async function confirmarBorrado() {
    if (!porBorrar) return;
    setBorrando(true);
    const copia = lista;
    setLista((previo) => previo.filter((t) => t.id !== porBorrar.id));
    try {
      const respuesta = await fetch(`/api/trabajadores/${porBorrar.id}`, {
        method: "DELETE",
      });
      if (!respuesta.ok) {
        setLista(copia);
        push("No se pudo eliminar.", "error");
      } else {
        push("Vendedor eliminado.");
        router.refresh();
      }
    } catch {
      setLista(copia);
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
            {esAdmin ? "Cuentas del sistema" : "Vendedores del negocio"}
          </h2>
          <p className="mt-0.5 max-w-2xl text-xs text-slate-600">
            {esAdmin ? (
              <>
                Aquí puedes cambiarle la contraseña a cualquiera, incluido el{" "}
                <strong>dueño del negocio</strong>. Al cambiarla se cierran sus
                sesiones abiertas.
              </>
            ) : (
              <>
                Crea una cuenta para cada persona que atiende el mostrador. Ellos{" "}
                <strong>solo pueden registrar y consultar ventas</strong>: no ven
                costos, ganancias, reportes ni pueden tocar los productos.
              </>
            )}
          </p>
        </div>
        <Button onClick={abrirNuevo}>+ Agregar vendedor</Button>
      </div>

      <div className="mt-4">
        {lista.length === 0 ? (
          <EmptyState
            icon="👥"
            title="Todavía trabajas solo"
            description="Si tienes empleados que atienden el mostrador, créales una cuenta. Podrán vender sin ver las ganancias del negocio."
            action={<Button onClick={abrirNuevo}>+ Agregar vendedor</Button>}
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {lista.map((trabajador) => (
              <li
                key={trabajador.id}
                className={`rounded-xl border p-4 ${
                  trabajador.active
                    ? "border-slate-200 bg-white"
                    : "border-slate-200 bg-slate-50 opacity-70"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-700">
                    {trabajador.name.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {trabajador.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {trabajador.role === "jefe" ? "Dueño del negocio" : "Vendedor"}{" "}
                      · desde {formatDate(trabajador.createdAt)}
                    </p>
                  </div>
                  {trabajador.role === "jefe" ? (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      Dueño
                    </span>
                  ) : !trabajador.active ? (
                    <span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                      Sin acceso
                    </span>
                  ) : null}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-200 pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => abrirEditar(trabajador)}
                  >
                    Editar
                  </Button>
                  {trabajador.role === "trabajador" ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => cambiarEstado(trabajador)}
                      >
                        {trabajador.active ? "Quitar acceso" : "Dar acceso"}
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setPorBorrar(trabajador)}
                      >
                        Borrar
                      </Button>
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Modal
        open={abierto}
        onClose={() => setAbierto(false)}
        title={
          editando
            ? editando.role === "jefe"
              ? `Cambiar la contraseña de ${editando.name}`
              : "Editar vendedor"
            : "Agregar vendedor"
        }
        description="Con estos datos entrará al sistema desde su celular o la computadora."
      >
        <form onSubmit={guardar} className="space-y-4">
          {error ? (
            <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}

          {editando?.role === "jefe" ? null : (
            <Field
              label="Nombre de la persona"
              hint="Este mismo nombre será su USUARIO para entrar al sistema."
            >
              <Input
                value={nombre}
                onChange={(evento) => setNombre(evento.target.value)}
                placeholder="María Rodríguez"
                required
                autoFocus
              />
            </Field>
          )}

          <Field
            label={editando ? "Nueva contraseña (opcional)" : "Contraseña"}
            hint={
              editando
                ? "Déjalo vacío si no quieres cambiarla."
                : "Mínimo 4 caracteres. Dásela a la persona."
            }
          >
            <Input
              type="text"
              value={clave}
              onChange={(evento) => setClave(evento.target.value)}
              placeholder="1234"
              required={!editando}
            />
          </Field>

          {nombre.trim() && editando?.role !== "jefe" ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-800">
              Para entrar escribirá:{" "}
              <strong>usuario &quot;{nombre.trim()}&quot;</strong>
              {clave ? (
                <>
                  {" "}
                  y <strong>contraseña &quot;{clave}&quot;</strong>
                </>
              ) : null}
              . Anótaselo.
            </div>
          ) : null}

          {editando?.role === "jefe" ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
              Al guardar, <strong>{editando.name}</strong> tendrá que entrar con
              la contraseña nueva. Se cerrarán sus sesiones abiertas. Anótasela
              antes de guardar.
            </div>
          ) : (
            <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs leading-relaxed text-sky-800">
              <strong>Este vendedor podrá:</strong> registrar ventas y ver el
              historial de ventas.
              <br />
              <strong>No podrá:</strong> ver ganancias ni costos, cambiar
              precios, tocar el inventario ni entrar a los ajustes.
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAbierto(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={guardando}>
              {editando ? "Guardar cambios" : "Crear cuenta"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={porBorrar !== null}
        title="Eliminar vendedor"
        message={`Se eliminará la cuenta de "${porBorrar?.name ?? ""}". Las ventas que registró se conservan.`}
        loading={borrando}
        onCancel={() => setPorBorrar(null)}
        onConfirm={confirmarBorrado}
      />
    </Card>
  );
}
