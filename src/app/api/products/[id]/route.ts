import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { products, stockMovements } from "@/db/schema";
import { bool, fail, int, ok, str, withJefe } from "@/lib/api";
import { toCents } from "@/lib/money";
import { listProducts } from "@/lib/products";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Ctx) {
  return withJefe(async (user, negocioId) => {
    const { id } = await params;
    const productId = Number(id);
    const body = await request.json();

    const [current] = await db
      .select()
      .from(products)
      .where(and(eq(products.id, productId), eq(products.userId, negocioId)))
      .limit(1);
    if (!current) return fail("Producto no encontrado.", 404);

    const name = str(body.name, current.name) || current.name;
    const sku = (str(body.sku, current.sku) || current.sku).toUpperCase();

    if (sku !== current.sku) {
      const dup = await db
        .select({ id: products.id })
        .from(products)
        .where(and(eq(products.userId, negocioId), eq(products.sku, sku)))
        .limit(1);
      if (dup.length > 0) return fail("Ya existe un producto con ese SKU.", 409);
    }

    const newStock = body.stock === undefined ? current.stock : int(body.stock);

    await db
      .update(products)
      .set({
        name,
        sku,
        description: str(body.description) || null,
        categoryId: body.categoryId ? int(body.categoryId) : null,
        supplierId: body.supplierId ? int(body.supplierId) : null,
        unit: str(body.unit) || current.unit,
        costCents: body.cost === undefined ? current.costCents : toCents(body.cost),
        priceCents:
          body.price === undefined ? current.priceCents : toCents(body.price),
        stock: newStock,
        minStock: body.minStock === undefined ? current.minStock : int(body.minStock),
        location: str(body.location) || null,
        image: str(body.image) || null,
        active: bool(body.active, current.active),
        updatedAt: new Date(),
      })
      .where(and(eq(products.id, productId), eq(products.userId, negocioId)));

    if (newStock !== current.stock) {
      const delta = newStock - current.stock;
      await db.insert(stockMovements).values({
        userId: negocioId,
        productId,
        productName: name,
        type: "ajuste",
        quantity: Math.abs(delta),
        unitCostCents: current.costCents,
        reference: "Edición de producto",
        note: `Existencia ajustada de ${current.stock} a ${newStock}`,
      });
    }

    const cambios: string[] = [];
    if (name !== current.name) cambios.push(`nombre: ${current.name} → ${name}`);
    if (newStock !== current.stock) cambios.push(`existencia: ${current.stock} → ${newStock}`);
    const nuevoPrecio = body.price === undefined ? current.priceCents : toCents(body.price);
    if (nuevoPrecio !== current.priceCents) {
      cambios.push(`precio: ${(current.priceCents / 100).toFixed(0)} → ${(nuevoPrecio / 100).toFixed(0)}`);
    }
    const nuevoCosto = body.cost === undefined ? current.costCents : toCents(body.cost);
    if (nuevoCosto !== current.costCents) {
      cambios.push(`costo: ${(current.costCents / 100).toFixed(0)} → ${(nuevoCosto / 100).toFixed(0)}`);
    }
    await registrar({
      user,
      negocioId,
      accion: "producto_editado",
      detalle: `${name} (${sku})${cambios.length ? " · " + cambios.join(" · ") : " · sin cambios de precio o existencia"}`,
      entidad: "producto",
      entidadId: productId,
    });

    const [row] = (await listProducts(negocioId)).filter((p) => p.id === productId);
    return ok(row);
  });
}

export async function DELETE(_request: Request, { params }: Ctx) {
  return withJefe(async (user, negocioId) => {
    const { id } = await params;
    const [deleted] = await db
      .delete(products)
      .where(and(eq(products.id, Number(id)), eq(products.userId, negocioId)))
      .returning({ id: products.id });
    if (!deleted) return fail("Producto no encontrado.", 404);

    await registrar({
      user,
      negocioId,
      accion: "producto_borrado",
      detalle: `Borró el producto con id ${deleted.id}`,
      entidad: "producto",
      entidadId: deleted.id,
    });

    return ok({ id: deleted.id });
  });
}
