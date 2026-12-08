"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useToast } from "@/components/toast";

/**
 * Cuadro para subir una foto (de un producto o el logo del negocio).
 * Muestra la foto actual y permite cambiarla o quitarla.
 */
export function SubirFoto({
  valor,
  onCambio,
  etiqueta = "Foto",
  ayuda = "Toca para elegir una foto de tu teléfono o computadora.",
  redonda = false,
}: {
  valor: string | null;
  onCambio: (nombre: string | null) => void;
  etiqueta?: string;
  ayuda?: string;
  redonda?: boolean;
}) {
  const { push } = useToast();
  const entrada = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(false);

  async function elegida(archivo: File | undefined) {
    if (!archivo) return;
    setSubiendo(true);
    try {
      const datos = new FormData();
      datos.append("archivo", archivo);
      const respuesta = await fetch("/api/imagenes", {
        method: "POST",
        body: datos,
      });
      const cuerpo = await respuesta.json();
      if (!respuesta.ok) {
        push(cuerpo.error ?? "No se pudo subir la foto.", "error");
        return;
      }
      onCambio(cuerpo.nombre);
      push("Foto lista.");
    } catch {
      push("No se pudo subir la foto.", "error");
    } finally {
      setSubiendo(false);
      if (entrada.current) entrada.current.value = "";
    }
  }

  return (
    <div>
      <span className="mb-1.5 block text-xs font-medium text-slate-600">
        {etiqueta}
      </span>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => entrada.current?.click()}
          disabled={subiendo}
          className={`relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden border-2 border-dashed border-slate-300 bg-slate-50 transition hover:border-emerald-500 hover:bg-emerald-50 disabled:opacity-60 ${
            redonda ? "rounded-full" : "rounded-xl"
          }`}
        >
          {valor ? (
            <Image
              src={`/api/imagenes/${valor}`}
              alt="Foto"
              fill
              unoptimized
              className="object-cover"
            />
          ) : (
            <span className="text-2xl text-slate-400">{subiendo ? "…" : "📷"}</span>
          )}
        </button>

        <div className="min-w-0 flex-1">
          <p className="text-[11px] leading-relaxed text-slate-500">{ayuda}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => entrada.current?.click()}
              disabled={subiendo}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              {subiendo ? "Subiendo…" : valor ? "Cambiar" : "Elegir foto"}
            </button>
            {valor ? (
              <button
                type="button"
                onClick={() => onCambio(null)}
                className="rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 transition hover:bg-rose-50"
              >
                Quitar
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <input
        ref={entrada}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(evento) => void elegida(evento.target.files?.[0])}
      />
    </div>
  );
}
