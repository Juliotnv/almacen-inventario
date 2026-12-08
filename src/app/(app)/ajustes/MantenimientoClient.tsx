"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Field, Input, Modal, Select, Skeleton } from "@/components/ui";
import { useToast } from "@/components/toast";
import { formatDate, formatNumber } from "@/lib/money";

type Info = {
  almacenamiento: "incluida" | "postgresql";
  carpeta: string | null;
  tamano: string;
  ventas: number;
  renglones: number;
  movimientos: number;
  primeraVenta: string | null;
};

export function MantenimientoClient() {
  const router = useRouter();
  const { push } = useToast();
  const [info, setInfo] = useState<Info | null>(null);
  const [cargando, setCargando] = useState(true);
  const [copiado, setCopiado] = useState(false);

  const [abierto, setAbierto] = useState(false);
  const [meses, setMeses] = useState("24");
  const [clave, setClave] = useState("");
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cargar() {
    try {
      const respuesta = await fetch("/api/mantenimiento");
      if (respuesta.ok) setInfo((await respuesta.json()) as Info);
    } catch {
      /* se muestra el estado vacío */
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    void cargar();
  }, []);

  async function copiarRuta() {
    if (!info?.carpeta) return;
    try {
      await navigator.clipboard.writeText(info.carpeta);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      push("No se pudo copiar. Selecciona la ruta a mano.", "error");
    }
  }

  async function limpiar() {
    if (!clave) {
      setError("Escribe tu contraseña para confirmar.");
      return;
    }
    setBorrando(true);
    setError(null);
    try {
      const respuesta = await fetch("/api/mantenimiento", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: clave, meses: Number(meses) }),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        setError(datos.error ?? "No se pudo limpiar.");
        return;
      }
      push(
        `Se borraron ${datos.ventas} ventas y ${datos.movimientos} movimientos anteriores a ${datos.desde}.`,
      );
      setAbierto(false);
      setClave("");
      await cargar();
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setBorrando(false);
    }
  }

  return (
    <Card className="p-5 lg:col-span-3">
      <h2 className="text-sm font-semibold text-slate-900">
        Dónde se guardan tus datos
      </h2>
      <p className="mt-0.5 text-xs text-slate-600">
        Toda la información del negocio vive en esta computadora. Copia esa
        carpeta a una memoria USB para tener un respaldo.
      </p>

      {cargando ? (
        <div className="mt-4 space-y-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : !info ? (
        <p className="mt-4 text-xs text-slate-500">
          No se pudo leer la información de la base de datos.
        </p>
      ) : (
        <>
          {info.carpeta ? (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Carpeta de la base de datos
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <code className="min-w-0 flex-1 break-all rounded-lg bg-white px-3 py-2 font-mono text-xs text-slate-800 ring-1 ring-slate-200">
                  {info.carpeta}
                </code>
                <Button size="sm" variant="outline" onClick={copiarRuta}>
                  {copiado ? "¡Copiado!" : "Copiar ruta"}
                </Button>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Ocupa <strong className="text-slate-700">{info.tamano}</strong>.
                Para respaldar: cierra el sistema y copia la carpeta completa.
              </p>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs text-slate-600">
                Estás usando un servidor <strong>PostgreSQL</strong> externo. Los
                datos se guardan allí, no en una carpeta de esta aplicación.
              </p>
            </div>
          )}

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {[
              { etiqueta: "Ventas guardadas", valor: formatNumber(info.ventas) },
              { etiqueta: "Renglones de venta", valor: formatNumber(info.renglones) },
              { etiqueta: "Movimientos", valor: formatNumber(info.movimientos) },
            ].map((dato) => (
              <div
                key={dato.etiqueta}
                className="rounded-lg border border-slate-200 bg-white p-3"
              >
                <p className="text-[11px] uppercase tracking-wider text-slate-500">
                  {dato.etiqueta}
                </p>
                <p className="mt-1 text-lg font-semibold text-slate-900">
                  {dato.valor}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-amber-900">
                Borrar historial viejo
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-amber-800">
                Si el sistema va lento o quieres liberar espacio, puedes borrar
                las ventas y movimientos antiguos.
                {info.primeraVenta
                  ? ` Tu primera venta fue el ${formatDate(info.primeraVenta)}.`
                  : ""}{" "}
                <strong>Los productos no se tocan.</strong>
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                setAbierto(true);
                setClave("");
                setError(null);
              }}
              disabled={info.ventas === 0 && info.movimientos === 0}
            >
              Limpiar datos viejos
            </Button>
          </div>
        </>
      )}

      <Modal
        open={abierto}
        onClose={() => setAbierto(false)}
        title="Borrar historial viejo"
        description="Esta acción no se puede deshacer. Haz un respaldo antes."
        width="max-w-md"
      >
        <div className="space-y-4">
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs leading-relaxed text-rose-800">
            Se borrarán las <strong>ventas y movimientos</strong> más antiguos
            que el período elegido. Tus productos, categorías, proveedores y
            existencias <strong>no se tocan</strong>.
          </div>

          <Field
            label="Conservar solo los últimos"
            hint="Todo lo anterior a ese tiempo se borrará."
          >
            <Select value={meses} onChange={(e) => setMeses(e.target.value)}>
              <option value="24">2 años</option>
              <option value="12">1 año</option>
              <option value="6">6 meses</option>
            </Select>
          </Field>

          <Field label="Escribe tu contraseña para confirmar">
            <Input
              type="password"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              placeholder="Tu contraseña"
              autoFocus
            />
          </Field>

          {error ? (
            <div className="animate-fade-up rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAbierto(false)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={limpiar} loading={borrando}>
              Borrar definitivamente
            </Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
}
