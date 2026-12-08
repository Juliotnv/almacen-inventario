import { db } from "@/db";
import { auditLog } from "@/db/schema";
import type { User } from "@/db/schema";

/**
 * REGISTRO DE ACTIVIDAD
 * =====================
 * Deja constancia de todo lo importante que pasa en el sistema:
 * quién lo hizo, qué hizo, cuándo y por cuánto dinero.
 *
 * Lo revisa la cuenta "admin" desde la pantalla de Actividad.
 * Nunca lanza errores: si el registro falla, la operación del usuario
 * debe continuar igual.
 */

export type { Accion } from "@/lib/acciones";
export { ACCIONES, textoAccion } from "@/lib/acciones";

import type { Accion } from "@/lib/acciones";

type Datos = {
  user: Pick<User, "id" | "name" | "role"> | null;
  negocioId?: number | null;
  accion: Accion;
  detalle: string;
  entidad?: string;
  entidadId?: string | number;
  importeCents?: number;
};

/** Anota una acción en el registro. Nunca interrumpe al usuario. */
export async function registrar(datos: Datos): Promise<void> {
  try {
    await db.insert(auditLog).values({
      businessId: datos.negocioId ?? null,
      userId: datos.user?.id ?? null,
      userName: datos.user?.name ?? "Desconocido",
      userRole: datos.user?.role ?? "",
      action: datos.accion,
      entity: datos.entidad ?? null,
      entityId:
        datos.entidadId === undefined ? null : String(datos.entidadId).slice(0, 60),
      description: datos.detalle.slice(0, 500),
      amountCents: datos.importeCents ?? null,
    });
  } catch (error) {
    console.error("[auditoría] no se pudo registrar:", error);
  }
}
