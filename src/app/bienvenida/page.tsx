import { redirect } from "next/navigation";
import { getInstalledOwner, getSessionUser } from "@/lib/auth";
import { SetupForm } from "./SetupForm";

export const dynamic = "force-dynamic";

export default async function WelcomePage() {
  const session = await getSessionUser();
  if (session) redirect("/dashboard");

  const installed = await getInstalledOwner();
  if (installed) redirect("/entrar");

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl border border-slate-200 bg-white/80 shadow-2xl backdrop-blur-xl lg:grid-cols-2">
        <div className="relative hidden flex-col justify-between border-r border-slate-200 bg-gradient-to-br from-emerald-50 via-white to-cyan-50 p-10 lg:flex">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-xl shadow-sm">
              🏬
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Almacen</p>
              <p className="text-[11px] text-slate-500">Instalación inicial</p>
            </div>
          </div>

          <div>
            <h2 className="text-3xl font-semibold leading-tight tracking-tight text-slate-900">
              Bienvenido a
              <br />
              <span className="bg-gradient-to-r from-emerald-300 to-cyan-300 bg-clip-text text-transparent">
                Almacen
              </span>
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-500">
              Configura tu negocio en menos de un minuto. Después podrás capturar
              tus productos con su costo y precio de venta, y ver cuánto ganas
              cada día, cada mes y en el año.
            </p>

            <ol className="mt-8 space-y-4 text-sm">
              {[
                { n: "1", t: "Configura tu negocio", d: "Nombre, moneda y contraseña" },
                { n: "2", t: "Captura tus productos", d: "Costo, precio y existencia" },
                { n: "3", t: "Registra tus ventas", d: "El stock baja automáticamente" },
                { n: "4", t: "Revisa tus ganancias", d: "Del día, del mes y del año" },
              ].map((step) => (
                <li key={step.n} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-semibold text-emerald-700">
                    {step.n}
                  </span>
                  <div>
                    <p className="font-medium text-slate-800">{step.t}</p>
                    <p className="text-xs text-slate-500">{step.d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <p className="text-[11px] text-slate-500">
            Tus datos se guardan solo en esta computadora
          </p>
        </div>

        <div className="p-8 sm:p-10">
          <SetupForm />
        </div>
      </div>
    </div>
  );
}
