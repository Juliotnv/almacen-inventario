"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ayudaPara } from "@/lib/ayuda";

/**
 * Botón "?" flotante.
 * Al tocarlo explica, en palabras sencillas, para qué sirve la pantalla
 * en la que está el usuario y cómo usarla paso a paso.
 */
export function AyudaBoton() {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  const [pulso, setPulso] = useState(false);
  const ayuda = ayudaPara(ruta);

  // Se cierra al cambiar de pantalla
  useEffect(() => {
    setAbierto(false);
  }, [ruta]);

  // La primera vez que alguien usa el sistema, el botón late para que lo note
  useEffect(() => {
    try {
      const visto = window.localStorage.getItem("almacen_ayuda_vista");
      if (!visto) setPulso(true);
    } catch {
      /* si el navegador no deja guardar, no pasa nada */
    }
  }, []);

  useEffect(() => {
    if (!abierto) return;
    const cerrarConEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    document.addEventListener("keydown", cerrarConEsc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", cerrarConEsc);
      document.body.style.overflow = "";
    };
  }, [abierto]);

  function abrir() {
    setAbierto(true);
    setPulso(false);
    try {
      window.localStorage.setItem("almacen_ayuda_vista", "1");
    } catch {
      /* sin importancia */
    }
  }

  if (!ayuda) return null;

  return (
    <>
      {/* Botón flotante */}
      <button
        onClick={abrir}
        aria-label="Ayuda de esta pantalla"
        className="group fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-emerald-600 py-3 pl-3 pr-4 text-white shadow-lg shadow-emerald-600/30 transition hover:bg-emerald-700 sm:bottom-6 sm:right-6"
      >
        {pulso ? (
          <span className="absolute inset-0 animate-ping rounded-full bg-emerald-500 opacity-40" />
        ) : null}
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-slate-100/10 text-base font-bold">
          ?
        </span>
        <span className="relative text-sm font-semibold">
          ¿Cómo funciona esto?
        </span>
      </button>

      {!abierto ? null : (
        <div className="fixed inset-0 z-[60] flex justify-end">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setAbierto(false)}
            role="presentation"
          />

          <aside className="animate-fade-up relative flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
            {/* Encabezado */}
            <div className="flex items-start gap-3 border-b border-slate-200 p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-xl">
                {ayuda.icono}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-600">
                  Guía rápida
                </p>
                <h2 className="text-lg font-semibold text-slate-900">
                  {ayuda.titulo}
                </h2>
              </div>
              <button
                onClick={() => setAbierto(false)}
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
                aria-label="Cerrar ayuda"
              >
                <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M4 4l8 8M12 4l-8 8"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            {/* Contenido */}
            <div className="flex-1 overflow-y-auto p-5">
              <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                {ayuda.resumen}
              </p>

              <ol className="mt-5 space-y-4">
                {ayuda.pasos.map((paso, indice) => (
                  <li key={paso.titulo} className="flex gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-semibold text-emerald-700">
                      {indice + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900">
                        {paso.titulo}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        {paso.texto}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              {ayuda.consejo ? (
                <div className="mt-5 rounded-xl border border-amber-500/25 bg-amber-50 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                    💡 Consejo
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-amber-900/85">
                    {ayuda.consejo}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="border-t border-slate-200 p-4">
              <button
                onClick={() => setAbierto(false)}
                className="w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
              >
                Entendido
              </button>
              <p className="mt-2 text-center text-[11px] text-slate-500">
                Este botón cambia según la pantalla donde estés
              </p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
