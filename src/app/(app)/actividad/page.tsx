import { PageHeader } from "@/components/AppShell";
import { requireAdmin } from "@/lib/session";
import { verifyPassword } from "@/lib/password";
import { ADMIN_CLAVE_INICIAL } from "@/db/bootstrap";
import { ActividadClient } from "./ActividadClient";

export const dynamic = "force-dynamic";

export default async function ActividadPage() {
  const user = await requireAdmin();
  const avisoClave = verifyPassword(ADMIN_CLAVE_INICIAL, user.passwordHash);

  return (
    <div>
      <PageHeader
        title="Registro de actividad"
        description="Todo lo que hace cada persona en el sistema, con fecha y hora."
      />
      {avisoClave ? (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3">
          <span className="text-lg">🔑</span>
          <p className="min-w-0 flex-1 text-xs leading-relaxed text-amber-900">
            Esta cuenta todavía usa la contraseña de fábrica{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono">admin123</code>.
            Cualquiera que la conozca puede ver toda la actividad del negocio.{" "}
            <strong>Cámbiala en Ajustes.</strong>
          </p>
        </div>
      ) : null}

      <ActividadClient currency={user.currency} />
    </div>
  );
}
