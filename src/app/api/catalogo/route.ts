import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { bool, ok, str, withJefe } from "@/lib/api";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";

/** Cuántos productos se publicarían con los ajustes actuales. */
export async function GET() {
  return withJefe(async (_user, negocioId) => {
    const [fila] = (
      await db.execute(sql`
        select count(*)::int as publicables
        from products
        where user_id = ${negocioId} and active and price_cents > 0
      `)
    ).rows as unknown as { publicables: number }[];

    return ok({ publicables: Number(fila?.publicables ?? 0) });
  });
}

/** Enciende o apaga el catálogo público y ajusta qué muestra. */
export async function PATCH(request: Request) {
  return withJefe(async (user, negocioId) => {
    const body = await request.json();

    const catalogEnabled = bool(body.catalogEnabled, false);
    const catalogShowStock = bool(body.catalogShowStock, false);
    const catalogPhone = str(body.catalogPhone).slice(0, 40);
    const catalogMessage = str(body.catalogMessage).slice(0, 300);

    const [actualizado] = await db
      .update(users)
      .set({
        catalogEnabled,
        catalogShowStock,
        catalogPhone: catalogPhone || null,
        catalogMessage: catalogMessage || null,
      })
      .where(eq(users.id, negocioId))
      .returning({
        catalogEnabled: users.catalogEnabled,
        catalogShowStock: users.catalogShowStock,
        catalogPhone: users.catalogPhone,
        catalogMessage: users.catalogMessage,
      });

    await registrar({
      user,
      negocioId,
      accion: "ajustes_cambiados",
      detalle: catalogEnabled
        ? "Publicó el catálogo en internet"
        : "Quitó el catálogo de internet",
    });

    return ok(actualizado);
  });
}
