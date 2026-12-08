import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { fail, ok, str, withJefe } from "@/lib/api";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  return withJefe(async (user, negocioId) => {
    const body = await request.json();
    const patch: Record<string, unknown> = {};

    /*
     * Ojo con dos cosas distintas:
     *  - El nombre del NEGOCIO y la moneda son del negocio (del jefe).
     *  - El nombre propio y la contraseña son de quien está entrando.
     */
    if (body.businessName !== undefined || body.name !== undefined) {
      patch.name = str(body.name, user.name) || user.name;
      patch.businessName =
        str(body.businessName, user.businessName) || user.businessName;
      patch.currency = (
        str(body.currency, user.currency) || user.currency
      ).toUpperCase();
    }

    if (body.logoImage !== undefined) {
      patch.logoImage = str(body.logoImage) || null;
    }

    const newPassword = str(body.newPassword);
    if (newPassword) {
      if (newPassword.length < 4) {
        return fail("La nueva contraseña debe tener al menos 4 caracteres.");
      }
      // Si la contraseña fue reiniciada, no pedimos la anterior.
      if (user.passwordHash) {
        const currentPassword = str(body.currentPassword);
        if (!verifyPassword(currentPassword, user.passwordHash)) {
          return fail("La contraseña actual no es correcta.");
        }
      }
      patch.passwordHash = hashPassword(newPassword);
    }

    if (Object.keys(patch).length === 0) {
      return fail("No hay cambios que guardar.");
    }

    // Si cambia datos del negocio, se guardan en la cuenta del dueño.
    const cambiaNegocio =
      patch.businessName !== undefined || patch.currency !== undefined;
    const destino = cambiaNegocio && user.role === "admin" ? negocioId : user.id;

    // La contraseña siempre se guarda en la cuenta de quien la cambia.
    if (patch.passwordHash && destino !== user.id) {
      await db
        .update(users)
        .set({ passwordHash: String(patch.passwordHash) })
        .where(eq(users.id, user.id));
      delete patch.passwordHash;
    }

    const [updated] = await db
      .update(users)
      .set(patch)
      .where(eq(users.id, destino))
      .returning({
        id: users.id,
        name: users.name,
        businessName: users.businessName,
        currency: users.currency,
      });

    await registrar({
      user,
      negocioId,
      accion: patch.passwordHash ? "contrasena_cambiada" : "ajustes_cambiados",
      detalle: patch.passwordHash
        ? "Cambió su propia contraseña"
        : `Negocio: ${patch.businessName} · moneda: ${patch.currency}`,
    });

    return ok(updated);
  });
}
