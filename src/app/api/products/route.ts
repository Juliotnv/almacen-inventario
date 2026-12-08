import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { products, stockMovements } from "@/db/schema";
import { bool, fail, int, ok, str, withJefe, withUser } from "@/lib/api";
import { toCents } from "@/lib/money";
import { listProducts } from "@/lib/products";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";

export async function GET() {
  return withUser(async (_user, negocioId) => ok(await listProducts(negocioId)));
}

export async function POST(request: Request) {
  return withJefe(async (user, negocioId) => {
    const body = await request.json();
    const name = str(body.name);
    const sku = str(body.sku).toUpperCase();
    if (!name) return fail("El nombre del producto es obligatorio.");
    if (!sku) return fail("El código (SKU) es obligatorio.");

    const existing = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.userId, negocioId), eq(products.sku, sku)))
      .limit(1);
    if (existing.length > 0) return fail("Ya existe un producto con ese SKU.", 409);

    const stock = int(body.stock, 0);
    const costCents = toCents(body.cost);

    const [created] = await db
      .insert(products)
      .values({
        userId: negocioId,
        sku,
        name,
        description: str(body.description) || null,
        categoryId: body.categoryId ? int(body.categoryId) : null,
        supplierId: body.supplierId ? int(body.supplierId) : null,
        unit: str(body.unit) || "pieza",
        costCents,
        priceCents: toCents(body.price),
        stock,
        minStock: int(body.minStock, 0),
        location: str(body.location) || null,
        image: str(body.image) || null,
        active: bool(body.active, true),
      })
      .returning();

    if (created && stock > 0) {
      await db.insert(stockMovements).values({
        userId: negocioId,
        productId: created.id,
        productName: created.name,
        type: "entrada",
        quantity: stock,
        unitCostCents: costCents,
        reference: "Alta de producto",
        note: "Existencia inicial registrada al crear el producto",
      });
    }

    await registrar({
      user,
      negocioId,
      accion: "producto_creado",
      detalle: `${name} (${sku}) · costo ${(costCents / 100).toFixed(0)} · existencia inicial ${stock}`,
      entidad: "producto",
      entidadId: created?.id,
    });

    const row = (await listProducts(negocioId)).find((p) => p.id === created?.id);
    return ok(row ?? created, 201);
  });
}
