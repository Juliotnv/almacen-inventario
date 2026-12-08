import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, saleItems, sales, stockMovements } from "@/db/schema";
import { fail, ok, str, withUser } from "@/lib/api";
import { confirmarContrasena } from "@/lib/auth";
import { registrar } from "@/lib/auditoria";
import type { SaleRow } from "@/lib/types";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Ctx) {
  return withUser(async (user, negocioId) => {
    const { id } = await params;
    const [sale] = await db
      .select()
      .from(sales)
      .where(and(eq(sales.id, Number(id)), eq(sales.userId, negocioId)))
      .limit(1);
    if (!sale) return fail("Venta no encontrada.", 404);

    const items = await db
      .select()
      .from(saleItems)
      .where(eq(saleItems.saleId, sale.id));

    const result: SaleRow = {
      id: sale.id,
      folio: sale.folio,
      customerName: sale.customerName,
      paymentMethod: sale.paymentMethod,
      subtotalCents: sale.subtotalCents,
      discountCents: sale.discountCents,
      surchargePercent: sale.surchargePercent,
      surchargeCents: sale.surchargeCents,
      totalCents: sale.totalCents,
      costCents: sale.costCents,
      profitCents: sale.profitCents,
      note: sale.note,
      soldAt: sale.soldAt.toISOString(),
      sellerName: sale.sellerName,
      itemCount: items.length,
      items: items.map((i) => ({
        id: i.id,
        productId: i.productId,
        productName: i.productName,
        sku: i.sku,
        quantity: i.quantity,
        unitPriceCents: i.unitPriceCents,
        unitCostCents: i.unitCostCents,
        lineTotalCents: i.lineTotalCents,
        lineCostCents: i.lineCostCents,
      })),
    };
    return ok(result);
  });
}

export async function DELETE(request: Request, { params }: Ctx) {
  return withUser(async (user, negocioId) => {
    const { id } = await params;
    const saleId = Number(id);

    // Cancelar una venta devuelve mercancía al almacén y borra dinero:
    // por eso siempre se pide la contraseña de quien lo hace.
    let password = "";
    try {
      const body = await request.json();
      password = str(body.password);
    } catch {
      password = "";
    }
    if (!password) {
      return fail("Escribe tu contraseña para cancelar la venta.", 400);
    }
    if (!(await confirmarContrasena(password))) {
      return fail("Contraseña incorrecta. La venta no se canceló.", 401);
    }

    const [sale] = await db
      .select()
      .from(sales)
      .where(and(eq(sales.id, saleId), eq(sales.userId, negocioId)))
      .limit(1);
    if (!sale) return fail("Venta no encontrada.", 404);

    const items = await db
      .select()
      .from(saleItems)
      .where(eq(saleItems.saleId, saleId));

    await db.transaction(async (tx) => {
      for (const item of items) {
        if (!item.productId) continue;
        await tx
          .update(products)
          .set({
            stock: sql`${products.stock} + ${item.quantity}`,
            updatedAt: new Date(),
          })
          .where(
            and(eq(products.id, item.productId), eq(products.userId, negocioId)),
          );
      }
      await tx
        .delete(stockMovements)
        .where(
          and(
            eq(stockMovements.userId, negocioId),
            eq(stockMovements.reference, sale.folio),
            eq(stockMovements.type, "venta"),
          ),
        );
      await tx.delete(sales).where(eq(sales.id, saleId));
    });

    await registrar({
      user,
      negocioId,
      accion: "venta_cancelada",
      detalle: `Canceló la venta ${sale.folio} (la había hecho ${sale.sellerName ?? "alguien"}) · se devolvieron ${items.length} renglón(es) al almacén`,
      entidad: "venta",
      entidadId: saleId,
      importeCents: sale.totalCents,
    });

    return ok({ id: saleId, restored: items.length });
  });
}
