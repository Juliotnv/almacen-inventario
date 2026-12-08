import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="card max-w-md p-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-200 text-2xl">
          🔎
        </div>
        <h1 className="text-lg font-semibold text-slate-900">
          Esta página no existe
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          La sección que buscas no está disponible en el sistema de almacén.
        </p>
        <Link
          href="/dashboard"
          className="mt-5 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-400"
        >
          Volver al panel
        </Link>
      </div>
    </div>
  );
}
