import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { publicarClaveSucursal } from "@/db/bootstrap";
import { bool, ok, withJefe } from "@/lib/api";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";

/**
 * ACCESO DE SUCURSALES
 * ====================
 * La tienda principal guarda los datos. Las demás tiendas entran al sistema
 * completo a través de internet, usando una clave secreta.
 *
 * Es distinto del catálogo público:
 *   · Catálogo   → lo ve cualquiera, solo productos y precios.
 *   · Sucursales → entran al sistema entero, pero necesitan esta clave.
 */

export async function GET() {
  return withJefe(async (_user, negocioId) => {
    const [negocio] = await db
      .select({ branchKey: users.branchKey })
      .from(users)
      .where(eq(users.id, negocioId))
      .limit(1);

    return ok({ activo: Boolean(negocio?.branchKey), clave: negocio?.branchKey ?? null });
  });
}

/** Enciende o apaga el acceso, y genera una clave nueva. */
export async function POST(request: Request) {
  return withJefe(async (user, negocioId) => {
    const body = await request.json();
    const activar = bool(body.activar, true);

    const clave = activar ? randomBytes(24).toString("base64url") : null;

    await db
      .update(users)
      .set({ branchKey: clave })
      .where(eq(users.id, negocioId));

    await publicarClaveSucursal();

    await registrar({
      user,
      negocioId,
      accion: "ajustes_cambiados",
      detalle: activar
        ? "Activó el acceso para otras sucursales"
        : "Cerró el acceso de las otras sucursales",
    });

    return ok({ activo: Boolean(clave), clave });
  });
}
