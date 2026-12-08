import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, stockMovements } from "@/db/schema";
import { fail, ok, withJefe } from "@/lib/api";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, { params }: Ctx) {
  return withJefe(async (user, negocioId) => {
    const { id } = await params;
    const movementId = Number(id);

    const [movement] = await db
      .select()
      .from(stockMovements)
      .where(
        and(eq(stockMovements.id, movementId), eq(stockMovements.userId, negocioId)),
      )
      .limit(1);
    if (!movement) return fail("Movimiento no encontrado.", 404);
    if (movement.type === "venta") {
      return fail("Los movimientos de venta se cancelan desde la venta.", 400);
    }

    await db.transaction(async (tx) => {
      if (movement.productId) {
        if (movement.type === "entrada") {
          await tx
            .update(products)
            .set({ stock: sql`greatest(${products.stock} - ${movement.quantity}, 0)` })
            .where(eq(products.id, movement.productId));
        } else if (movement.type === "salida") {
          await tx
            .update(products)
            .set({ stock: sql`${products.stock} + ${movement.quantity}` })
            .where(eq(products.id, movement.productId));
        }
      }
      await tx.delete(stockMovements).where(eq(stockMovements.id, movementId));
    });

    await registrar({
      user,
      negocioId,
      accion: "movimiento_revertido",
      detalle: `Revirtió ${movement.type} de ${movement.quantity} · ${movement.productName}`,
      entidad: "movimiento",
      entidadId: movementId,
    });

    return ok({ id: movementId });
  });
}
