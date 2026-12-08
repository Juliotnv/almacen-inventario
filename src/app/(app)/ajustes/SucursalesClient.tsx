"use client";

import { useEffect, useState } from "react";
import { Button, Card } from "@/components/ui";
import { useToast } from "@/components/toast";

/**
 * Acceso de las otras tiendas.
 * La tienda principal guarda los datos; las demás se conectan a ella.
 */
export function SucursalesClient() {
  const { push } = useToast();
  const [activo, setActivo] = useState(false);
  const [clave, setClave] = useState<string | null>(null);
  const [urlPublica, setUrlPublica] = useState<string | null>(null);
  const [trabajando, setTrabajando] = useState(false);
  const [verClave, setVerClave] = useState(false);

  async function leer() {
    try {
      const [respSuc, respTunel] = await Promise.all([
        fetch("/api/sucursales"),
        fetch("/api/tunel"),
      ]);
      if (respSuc.ok) {
        const datos = await respSuc.json();
        setActivo(datos.activo);
        setClave(datos.clave);
      }
      if (respTunel.ok) {
        const datos = await respTunel.json();
        setUrlPublica(datos.activo ? datos.url : null);
      }
    } catch {
      /* sin importancia */
    }
  }

  useEffect(() => {
    void leer();
  }, []);

  async function cambiar(activar: boolean) {
    setTrabajando(true);
    try {
      const respuesta = await fetch("/api/sucursales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activar }),
      });
      if (!respuesta.ok) {
        push("No se pudo cambiar.", "error");
        return;
      }
      const datos = await respuesta.json();
      setActivo(datos.activo);
      setClave(datos.clave);
      push(
        activar
          ? "Acceso activado. Comparte el enlace con tus otras tiendas."
          : "Acceso cerrado. Las otras tiendas ya no pueden entrar.",
      );
    } catch {
      push("No se pudo conectar con el servidor.", "error");
    } finally {
      setTrabajando(false);
    }
  }

  const enlace =
    urlPublica && clave ? `${urlPublica}/api/sucursal?clave=${clave}` : null;

  return (
    <Card className="p-5 lg:col-span-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">
            Acceso para tus otras tiendas
          </h2>
          <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-slate-600">
            Esta computadora guarda los datos. Con esto, tus otras sucursales
            se conectan a ella por internet y trabajan con{" "}
            <strong>los mismos productos y ventas</strong>, sin pagar ningún
            servicio.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void cambiar(!activo)}
          disabled={trabajando}
          className={`relative h-7 w-12 shrink-0 rounded-full transition ${
            activo ? "bg-emerald-600" : "bg-slate-300"
          } disabled:opacity-50`}
          aria-label={activo ? "Cerrar acceso" : "Abrir acceso"}
        >
          <span
            className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
              activo ? "left-6" : "left-1"
            }`}
          />
        </button>
      </div>

      {!activo ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-medium text-slate-800">
            Acceso cerrado
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Solo esta computadora usa el sistema. Enciéndelo si tienes más
            tiendas que deban compartir los mismos datos.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {!urlPublica ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
              <p className="text-sm font-medium text-amber-900">
                Falta un paso: activar la conexión a internet
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-800">
                Sube y pulsa <strong>«🌐 Activar para internet»</strong> en la
                sección del catálogo. Esa misma conexión es la que usarán tus
                sucursales. Después vuelve aquí y copia el enlace.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-700">
                Enlace para las otras tiendas
              </p>
              <code className="mt-1.5 block break-all rounded-lg bg-white px-3 py-2 font-mono text-[11px] text-slate-900">
                {enlace}
              </code>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void navigator.clipboard
                      .writeText(enlace ?? "")
                      .then(() => push("Enlace copiado."))
                      .catch(() => push("Cópialo a mano.", "error"));
                  }}
                >
                  Copiar enlace
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setVerClave((previo) => !previo)}
                >
                  {verClave ? "Ocultar clave" : "Ver solo la clave"}
                </Button>
              </div>
              {verClave ? (
                <code className="mt-2 block break-all rounded-lg bg-white px-3 py-2 font-mono text-[11px] text-slate-700">
                  {clave}
                </code>
              ) : null}
            </div>
          )}

          <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
            <p className="text-sm font-medium text-sky-900">
              Cómo conectar una sucursal nueva
            </p>
            <ol className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-sky-800">
              <li>
                <strong>1.</strong> En la otra tienda, copia la carpeta del
                Almacen y ejecuta{" "}
                <code className="rounded bg-white px-1 py-0.5 font-mono">
                  INSTALAR-SUCURSAL.bat
                </code>
              </li>
              <li>
                <strong>2.</strong> Te pedirá el enlace de arriba. Pégalo.
              </li>
              <li>
                <strong>3.</strong> Listo: se crea un icono «Sucursal» en su
                Escritorio. Cada persona entra con su usuario y contraseña.
              </li>
            </ol>
            <p className="mt-2 text-[11px] leading-relaxed text-sky-800">
              La sucursal <strong>no guarda datos propios</strong>: trabaja
              directamente sobre los de esta computadora.
            </p>
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-800">
            <strong>Importante:</strong> esta computadora debe quedar{" "}
            <strong>encendida y con el Almacen abierto</strong> mientras las
            otras tiendas trabajen. Si la apagas, ellas no podrán vender.
          </div>

          <button
            type="button"
            onClick={() => void cambiar(true)}
            disabled={trabajando}
            className="text-xs font-medium text-rose-700 underline-offset-2 hover:underline disabled:opacity-50"
          >
            Generar una clave nueva (las sucursales tendrán que reconectarse)
          </button>
        </div>
      )}
    </Card>
  );
}
