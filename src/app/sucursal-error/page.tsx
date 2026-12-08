export const dynamic = "force-dynamic";

export default function SucursalError() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="card max-w-md p-8 text-center">
        <p className="text-4xl">🔑</p>
        <h1 className="mt-3 text-lg font-semibold text-slate-900">
          No se pudo entrar como sucursal
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          La clave no es válida o fue cambiada. Pídele al dueño el enlace
          actual desde <strong>Ajustes → Acceso para tus otras tiendas</strong>.
        </p>
        <a
          href="/catalogo"
          className="mt-5 inline-block rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Ver el catálogo
        </a>
      </div>
    </main>
  );
}
