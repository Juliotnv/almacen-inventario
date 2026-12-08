"use client";

import { useEffect } from "react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="card max-w-md p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-2xl">
          ⚠️
        </div>
        <h1 className="text-lg font-semibold text-slate-900">
          Algo salió mal en el almacén
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          No pudimos cargar esta sección. Vuelve a intentarlo; si el problema
          continúa, revisa la conexión con la base de datos.
        </p>
        <button
          onClick={reset}
          className="mt-5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-400"
        >
          Reintentar
        </button>
      </div>
    </div>
  );
}
