"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Card, EmptyState, Field, Input, Select, Skeleton } from "@/components/ui";
import { formatDateTime, formatMoney, formatNumber } from "@/lib/money";
import { ACCIONES } from "@/lib/acciones";

type Registro = {
  id: number;
  userName: string;
  userRole: string;
  action: string;
  entity: string | null;
  description: string;
  amountCents: number | null;
  createdAt: string;
};

type Datos = {
  registros: Registro[];
  personas: string[];
  resumen: { total: number; hoy: number; cancelaciones: number };
};

const TONOS: Record<string, string> = {
  verde: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rojo: "bg-rose-50 text-rose-700 ring-rose-200",
  ambar: "bg-amber-50 text-amber-700 ring-amber-200",
  azul: "bg-sky-50 text-sky-700 ring-sky-200",
  gris: "bg-slate-100 text-slate-600 ring-slate-200",
};

function etiquetaRol(rol: string): string {
  if (rol === "jefe") return "Dueño";
  if (rol === "admin") return "Supervisión";
  if (rol === "trabajador") return "Vendedor";
  return rol;
}

function hoyTexto(offsetDias = 0): string {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + offsetDias);
  return fecha.toISOString().slice(0, 10);
}

export function ActividadClient({ currency }: { currency: string }) {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [persona, setPersona] = useState("");
  const [accion, setAccion] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const parametros = new URLSearchParams();
      if (persona) parametros.set("persona", persona);
      if (accion) parametros.set("accion", accion);
      if (desde) parametros.set("desde", desde);
      if (hasta) parametros.set("hasta", hasta);
      const respuesta = await fetch(`/api/actividad?${parametros}`);
      if (respuesta.ok) setDatos((await respuesta.json()) as Datos);
    } catch {
      /* se muestra el estado vacío */
    } finally {
      setCargando(false);
    }
  }, [persona, accion, desde, hasta]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const hayFiltro = Boolean(persona || accion || desde || hasta);

  return (
    <div>
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        {[
          { etiqueta: "Acciones registradas", valor: datos?.resumen.total ?? 0, tono: "text-slate-900" },
          { etiqueta: "Acciones de hoy", valor: datos?.resumen.hoy ?? 0, tono: "text-sky-700" },
          { etiqueta: "Ventas canceladas", valor: datos?.resumen.cancelaciones ?? 0, tono: "text-rose-700" },
        ].map((dato) => (
          <Card key={dato.etiqueta} className="p-4">
            <p className="text-[11px] uppercase tracking-wider text-slate-500">
              {dato.etiqueta}
            </p>
            <p className={`mt-1.5 text-2xl font-semibold ${dato.tono}`}>
              {formatNumber(dato.valor)}
            </p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-end gap-2 border-b border-slate-200 p-4">
          <Field label="Persona" className="w-44">
            <Select value={persona} onChange={(e) => setPersona(e.target.value)}>
              <option value="">Todas</option>
              {(datos?.personas ?? []).map((nombre) => (
                <option key={nombre} value={nombre}>
                  {nombre}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Tipo de acción" className="w-52">
            <Select value={accion} onChange={(e) => setAccion(e.target.value)}>
              <option value="">Todas</option>
              {Object.entries(ACCIONES).map(([clave, info]) => (
                <option key={clave} value={clave}>
                  {info.texto}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Desde" className="w-36">
            <Input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
          </Field>
          <Field label="Hasta" className="w-36">
            <Input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
          </Field>
          <Button
            variant="outline"
            onClick={() => {
              setDesde(hoyTexto());
              setHasta(hoyTexto());
            }}
          >
            Hoy
          </Button>
          {hayFiltro ? (
            <Button
              variant="ghost"
              onClick={() => {
                setPersona("");
                setAccion("");
                setDesde("");
                setHasta("");
              }}
            >
              Limpiar
            </Button>
          ) : null}
        </div>

        {cargando ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : !datos || datos.registros.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon="📋"
              title={hayFiltro ? "Nada con esos filtros" : "Todavía no hay actividad"}
              description={
                hayFiltro
                  ? "Prueba con otra persona, otro tipo de acción u otras fechas."
                  : "En cuanto alguien entre al sistema, venda o cambie algo, quedará anotado aquí."
              }
            />
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {datos.registros.map((registro) => {
              const info = ACCIONES[registro.action] ?? {
                texto: registro.action,
                icono: "•",
                tono: "gris" as const,
              };
              return (
                <li
                  key={registro.id}
                  className="flex items-start gap-3 px-4 py-3 transition hover:bg-slate-50"
                >
                  <span
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-base ring-1 ring-inset ${TONOS[info.tono]}`}
                  >
                    {info.icono}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {registro.userName}
                      </span>
                      <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                        {etiquetaRol(registro.userRole)}
                      </span>
                      <span className="text-sm text-slate-700">
                        {info.texto.toLowerCase()}
                      </span>
                    </div>
                    <p className="mt-0.5 break-words text-xs leading-relaxed text-slate-600">
                      {registro.description}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    {registro.amountCents !== null ? (
                      <p className="text-sm font-semibold text-slate-900">
                        {formatMoney(registro.amountCents, currency)}
                      </p>
                    ) : null}
                    <p className="text-[11px] text-slate-500">
                      {formatDateTime(registro.createdAt)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {datos && datos.registros.length >= 300 ? (
        <p className="mt-3 text-center text-xs text-slate-500">
          Se muestran las 300 acciones más recientes. Usa los filtros para ver
          otras.
        </p>
      ) : null}
    </div>
  );
}
