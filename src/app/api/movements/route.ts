import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, stockMovements } from "@/db/schema";
import { fail, int, ok, str, withJefe } from "@/lib/api";
import { toCents } from "@/lib/money";
import { registrar } from "@/lib/auditoria";
import type { MovementRow } from "@/lib/types";

export const dynamic = "force-dynamic";

const TYPES = new Set(["entrada", "salida", "ajuste"]);

export async function GET(request: Request) {
  return withJefe(async (user, negocioId) => {
    const url = new URL(request.url);
    const limit = Math.min(Number(url.searchParams.get("limit") ?? 150), 400);
    const rows = await db
      .select()
      .from(stockMovements)
      .where(eq(stockMovements.userId, negocioId))
      .orderBy(desc(stockMovements.createdAt), desc(stockMovements.id))
      .limit(limit);

    const result: MovementRow[] = rows.map((r) => ({
      id: r.id,
      productId: r.productId,
      productName: r.productName,
      type: r.type,
      quantity: r.quantity,
      unitCostCents: r.unitCostCents,
      reference: r.reference,
      note: r.note,
      createdAt: r.createdAt.toISOString(),
    }));
    return ok(result);
  });
}

export async function POST(request: Request) {
  return withJefe(async (user, negocioId) => {
    const body = await request.json();
    const productId = int(body.productId);
    const type = str(body.type) || "entrada";
    const quantity = int(body.quantity);

    if (!productId) return fail("Selecciona un producto.");
    if (!TYPES.has(type)) return fail("Tipo de movimiento no válido.");
    if (quantity <= 0 && type !== "ajuste") {
      return fail("La cantidad debe ser mayor a cero.");
    }
    if (quantity < 0) return fail("La cantidad no puede ser negativa.");

    const [product] = await db
      .select()
      .from(products)
      .where(and(eq(products.id, productId), eq(products.userId, negocioId)))
      .limit(1);
    if (!product) return fail("Producto no encontrado.", 404);

    if (type === "salida" && product.stock < quantity) {
      return fail(
        `No puedes sacar ${quantity}; solo hay ${product.stock} en existencia.`,
      );
    }

    const unitCostCents =
      body.unitCost === undefined || body.unitCost === ""
        ? product.costCents
        : toCents(body.unitCost);

    const created = await db.transaction(async (tx) => {
      if (type === "entrada") {
        await tx
          .update(products)
          .set({
            stock: sql`${products.stock} + ${quantity}`,
            costCents: unitCostCents > 0 ? unitCostCents : product.costCents,
            updatedAt: new Date(),
          })
          .where(eq(products.id, productId));
      } else if (type === "salida") {
        await tx
          .update(products)
          .set({
            stock: sql`${products.stock} - ${quantity}`,
            updatedAt: new Date(),
          })
          .where(eq(products.id, productId));
      } else {
        await tx
          .update(products)
          .set({ stock: quantity, updatedAt: new Date() })
          .where(eq(products.id, productId));
      }

      const [movement] = await tx
        .insert(stockMovements)
        .values({
          userId: negocioId,
          productId,
          productName: product.name,
          type,
          quantity,
          unitCostCents,
          reference: str(body.reference) || null,
          note:
            str(body.note) ||
            (type === "ajuste"
              ? `Existencia fijada en ${quantity}`
              : type === "entrada"
                ? "Entrada de mercancía"
                : "Salida de mercancía"),
        })
        .returning();
      return movement;
    });

    await registrar({
      user,
      negocioId,
      accion: "movimiento_registrado",
      detalle: `${type} de ${quantity} · ${product.name}${str(body.reference) ? ` · ref: ${str(body.reference)}` : ""}`,
      entidad: "movimiento",
      entidadId: created.id,
    });

    const result: MovementRow = {
      id: created.id,
      productId: created.productId,
      productName: created.productName,
      type: created.type,
      quantity: created.quantity,
      unitCostCents: created.unitCostCents,
      reference: created.reference,
      note: created.note,
      createdAt: created.createdAt.toISOString(),
    };
    return ok(result, 201);
  });
}
