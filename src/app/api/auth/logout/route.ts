import { destroySession, getSessionUser } from "@/lib/auth";
import { ok } from "@/lib/api";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const user = await getSessionUser();
    if (user) {
      await registrar({
        user,
        negocioId: user.role === "jefe" ? user.id : (user.ownerId ?? null),
        accion: "salir",
        detalle: "Cerró sesión en este aparato",
      });
    }
    await destroySession();
  } catch (error) {
    console.error("[logout]", error);
  }
  return ok({ ok: true });
}
