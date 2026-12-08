"use client";

import { useEffect, useState } from "react";
import { Button, Card, Field, Input, Modal } from "@/components/ui";
import { useToast } from "@/components/toast";

type Estado = {
  modo: "local" | "compartida";
  direccion: string | null;
  vieneDelSistema: boolean;
  carpetaLocal: string | null;
};

/**
 * Conectar varias sucursales a la misma base de datos.
 * Sin esto, cada computadora tiene sus propios datos por separado.
 */
export function ConexionClient() {
  const { push } = useToast();
  const [estado, setEstado] = useState<Estado | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [direccion, setDireccion] = useState("");
  const [probando, setProbando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [resultado, setResultado] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [listoParaGuardar, setListoParaGuardar] = useState(false);

  async function leer() {
    try {
      const respuesta = await fetch("/api/conexion");
      if (respuesta.ok) setEstado((await respuesta.json()) as Estado);
    } catch {
      /* sin importancia */
    }
  }

  useEffect(() => {
    void leer();
  }, []);

  async function probar() {
    setProbando(true);
    setError(null);
    setResultado(null);
    setListoParaGuardar(false);
    try {
      const respuesta = await fetch("/api/conexion", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ direccion }),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        setError(datos.error ?? "No se pudo conectar.");
        return;
      }
      setResultado(datos.mensaje);
      setListoParaGuardar(true);
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setProbando(false);
    }
  }

  async function guardar(quitar = false) {
    setGuardando(true);
    setError(null);
    try {
      const respuesta = await fetch("/api/conexion", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ direccion: quitar ? "" : direccion }),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        setError(datos.error ?? "No se pudo guardar.");
        return;
      }
      setAbierto(false);
      push("Guardado. Cierra y vuelve a abrir el Almacen para que surta efecto.");
      await leer();
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setGuardando(false);
    }
  }

  const compartida = estado?.modo === "compartida";

  return (
    <Card className="p-5 lg:col-span-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">
            Dónde se guardan los datos
          </h2>
          <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-slate-600">
            Lo normal es dejarlo en esta computadora. Solo cámbialo si
            contrataste una base de datos en internet (Neon, Supabase…). Para
            conectar otras tiendas <strong>no hace falta</strong>: usa la
            sección de arriba.
          </p>
        </div>
        <Button variant="outline" onClick={() => setAbierto(true)}>
          {compartida ? "Cambiar" : "Usar base externa"}
        </Button>
      </div>

      <div
        className={`mt-4 rounded-xl border p-4 ${
          compartida
            ? "border-emerald-200 bg-emerald-50"
            : "border-slate-200 bg-slate-50"
        }`}
      >
        {compartida ? (
          <>
            <p className="text-sm font-medium text-emerald-900">
              ✅ Conectada a una base compartida
            </p>
            <code className="mt-1.5 block break-all rounded-lg bg-white px-3 py-2 font-mono text-[11px] text-slate-800">
              {estado?.direccion}
            </code>
            <p className="mt-2 text-[11px] leading-relaxed text-emerald-800">
              Esta computadora ve los mismos datos que las demás sucursales
              conectadas a esa dirección.
              {estado?.vieneDelSistema
                ? " (Configurada desde el archivo .env)"
                : ""}
            </p>
          </>
        ) : (
          <>
            <p className="text-sm font-medium text-slate-800">
              💻 Datos solo en esta computadora
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Es lo normal si tienes una sola tienda. Los datos están en:
            </p>
            <code className="mt-1.5 block break-all rounded-lg bg-white px-3 py-2 font-mono text-[11px] text-slate-700">
              {estado?.carpetaLocal ?? "…"}
            </code>
          </>
        )}
      </div>

      <Modal
        open={abierto}
        onClose={() => setAbierto(false)}
        title="Base de datos externa"
        description="Todas las tiendas verán los mismos productos y ventas."
        width="max-w-xl"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-sky-200 bg-sky-50 p-3">
            <p className="text-xs font-semibold text-sky-900">
              Primero: crea la base de datos común (una sola vez)
            </p>
            <ol className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-sky-800">
              <li>
                <strong>1.</strong> Entra a{" "}
                <a
                  href="https://neon.tech"
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  neon.tech
                </a>{" "}
                (gratis) y crea una cuenta
              </li>
              <li>
                <strong>2.</strong> Crea un proyecto y copia la{" "}
                <strong>Connection string</strong>
              </li>
              <li>
                <strong>3.</strong> Pégala abajo. Haz lo mismo en{" "}
                <strong>cada sucursal</strong>, con la misma dirección.
              </li>
            </ol>
            <p className="mt-1.5 text-[11px] text-sky-800">
              También sirve Supabase, Railway o un PostgreSQL propio.
            </p>
          </div>

          <Field
            label="Dirección de la base compartida"
            hint="Empieza por postgresql:// — cópiala tal cual te la den."
          >
            <Input
              value={direccion}
              onChange={(evento) => {
                setDireccion(evento.target.value);
                setListoParaGuardar(false);
                setResultado(null);
              }}
              placeholder="postgresql://usuario:clave@servidor.neon.tech/almacen?sslmode=require"
            />
          </Field>

          {resultado ? (
            <p className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              ✅ {resultado}
            </p>
          ) : null}

          {error ? (
            <p className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          ) : null}

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-800">
            <strong>Ojo:</strong> al cambiar de base, los datos que tengas
            guardados solo en esta computadora <strong>no se copian solos</strong>.
            Si ya trabajaste aquí, apunta lo importante antes de cambiar.
            Después hay que <strong>cerrar y volver a abrir</strong> el Almacen.
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            {compartida ? (
              <Button
                variant="outline"
                onClick={() => void guardar(true)}
                loading={guardando}
              >
                Volver a datos locales
              </Button>
            ) : null}
            <Button variant="outline" onClick={probar} loading={probando}>
              Probar conexión
            </Button>
            <Button
              onClick={() => void guardar()}
              loading={guardando}
              disabled={!listoParaGuardar}
            >
              Guardar y conectar
            </Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
}
