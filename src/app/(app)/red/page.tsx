import { PageHeader } from "@/components/AppShell";
import { requireJefe } from "@/lib/session";
import { RedClient } from "./RedClient";

export const dynamic = "force-dynamic";

export default async function RedPage() {
  await requireJefe();

  return (
    <div>
      <PageHeader
        title="Usar desde el celular o tablet"
        description="Escanea el código con tu celular para abrir el sistema."
      />
      <RedClient />
    </div>
  );
}
