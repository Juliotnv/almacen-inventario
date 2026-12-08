import { and, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, saleItems, sales, stockMovements } from "@/db/schema";
import { fail, int, num, ok, str, withUser } from "@/lib/api";
import { registrar } from "@/lib/auditoria";
import { toCents } from "@/lib/money";
import type { SaleRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return withUser(async (user, negocioId) => {
    const url = new URL(request.url);
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    const limit = Math.min(Number(url.searchParams.get("limit") ?? 200), 500);

    const filters = [eq(sales.userId, negocioId)];
    if (from) filters.push(gte(sales.soldAt, new Date(`${from}T00:00:00`)));
    if (to) {
      const end = new Date(`${to}T00:00:00`);
      end.setDate(end.getDate() + 1);
      filters.push(lt(sales.soldAt, end));
    }

    const rows = await db
      .select({
        id: sales.id,
        folio: sales.folio,
        customerName: sales.customerName,
        paymentMethod: sales.paymentMethod,
        subtotalCents: sales.subtotalCents,
        discountCents: sales.discountCents,
        surchargePercent: sales.surchargePercent,
        surchargeCents: sales.surchargeCents,
        totalCents: sales.totalCents,
        costCents: sales.costCents,
        profitCents: sales.profitCents,
        note: sales.note,
        soldAt: sales.soldAt,
        sellerName: sales.sellerName,
        itemCount: sql<number>`(select coalesce(count(*),0)::int from sale_items si where si.sale_id = sales.id)`,
      })
      .from(sales)
      .where(and(...filters))
      .orderBy(desc(sales.soldAt))
      .limit(limit);

    const result: SaleRow[] = rows.map((r) => ({
      ...r,
      soldAt: r.soldAt.toISOString(),
      itemCount: Number(r.itemCount ?? 0),
    }));
    return ok(result);
  });
}

type IncomingItem = { productId: number; quantity: number; price?: string | number };

export async function POST(request: Request) {
  return withUser(async (user, negocioId) => {
    const body = await request.json();
    const rawItems: IncomingItem[] = Array.isArray(body.items) ? body.items : [];
    const cleaned = rawItems
      .map((item) => ({
        productId: int(item.productId),
        quantity: Math.max(1, int(item.quantity, 1)),
        priceCents: item.price === undefined || item.price === "" ? null : toCents(item.price),
      }))
      .filter((item) => item.productId > 0);

    if (cleaned.length === 0) {
      return fail("Agrega al menos un producto a la venta.");
    }

    const ids = [...new Set(cleaned.map((i) => i.productId))];
    const catalog = await db
      .select()
      .from(products)
      .where(and(eq(products.userId, negocioId), inArray(products.id, ids)));

    if (catalog.length !== ids.length) {
      return fail("Alguno de los productos ya no existe.");
    }

    const byId = new Map(catalog.map((p) => [p.id, p]));
    for (const item of cleaned) {
      const product = byId.get(item.productId);
      if (!product) continue;
      if (product.stock < item.quantity) {
        return fail(
          `Existencia insuficiente de "${product.name}". Disponible: ${product.stock}.`,
        );
      }
    }

    /*
     * SEGURIDAD: el precio lo manda el navegador, así que NO se puede
     * confiar en él. Solo el dueño puede vender a un precio distinto del
     * que tiene el producto; a los vendedores se les ignora lo que envíen
     * y siempre se usa el precio del catálogo.
     */
    const puedeCambiarPrecio = user.role === "jefe" || user.role === "admin";

    let subtotal = 0;
    let cost = 0;
    const lines = cleaned.map((item) => {
      const product = byId.get(item.productId)!;
      const unitPrice = puedeCambiarPrecio
        ? (item.priceCents ?? product.priceCents)
        : product.priceCents;
      const lineTotal = unitPrice * item.quantity;
      const lineCost = product.costCents * item.quantity;
      subtotal += lineTotal;
      cost += lineCost;
      return {
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        quantity: item.quantity,
        unitPriceCents: unitPrice,
        unitCostCents: product.costCents,
        lineTotalCents: lineTotal,
        lineCostCents: lineCost,
      };
    });

    const discount = Math.min(toCents(body.discount ?? 0), subtotal);

    /*
     * Recargo por pagar con transferencia (por ejemplo, 3000 + 20%).
     * Solo aplica a ese tipo de pago y se limita a un 100% como tope,
     * para que un error de tecleo no dispare el total.
     */
    const metodoPago = str(body.paymentMethod) || "efectivo";
    const porcientoPedido = Math.round(num(body.surchargePercent, 0));
    const surchargePercent =
      metodoPago === "transferencia"
        ? Math.max(0, Math.min(porcientoPedido, 100))
        : 0;
    const baseRecargo = subtotal - discount;
    const surcharge = Math.round((baseRecargo * surchargePercent) / 100);

    const total = baseRecargo + surcharge;

    const soldAtRaw = str(body.soldAt);
    const soldAt = soldAtRaw ? new Date(soldAtRaw) : new Date();
    const safeSoldAt = Number.isNaN(soldAt.getTime()) ? new Date() : soldAt;

    const countRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(sales)
      .where(eq(sales.userId, negocioId));
    let seq = Number(countRows[0]?.count ?? 0) + 1;
    let folio = `V-${String(seq).padStart(5, "0")}`;
    for (let attempt = 0; attempt < 25; attempt += 1) {
      const dup = await db
        .select({ id: sales.id })
        .from(sales)
        .where(and(eq(sales.userId, negocioId), eq(sales.folio, folio)))
        .limit(1);
      if (dup.length === 0) break;
      seq += 1;
      folio = `V-${String(seq).padStart(5, "0")}`;
    }

    const created = await db.transaction(async (tx) => {
      const [sale] = await tx
        .insert(sales)
        .values({
          userId: negocioId,
          folio,
          customerName: str(body.customerName) || null,
          paymentMethod: metodoPago,
          subtotalCents: subtotal,
          discountCents: discount,
          surchargePercent,
          surchargeCents: surcharge,
          totalCents: total,
          costCents: cost,
          profitCents: total - cost,
          note: str(body.note) || null,
          sellerId: user.id,
          sellerName: user.name,
          soldAt: safeSoldAt,
        })
        .returning();

      await tx.insert(saleItems).values(
        lines.map((line) => ({
          saleId: sale.id,
          productId: line.productId,
          productName: line.productName,
          sku: line.sku,
          quantity: line.quantity,
          unitPriceCents: line.unitPriceCents,
          unitCostCents: line.unitCostCents,
          lineTotalCents: line.lineTotalCents,
          lineCostCents: line.lineCostCents,
        })),
      );

      for (const line of lines) {
        await tx
          .update(products)
          .set({
            stock: sql`${products.stock} - ${line.quantity}`,
            updatedAt: new Date(),
          })
          .where(eq(products.id, line.productId));
      }

      await tx.insert(stockMovements).values(
        lines.map((line) => ({
          userId: negocioId,
          productId: line.productId,
          productName: line.productName,
          type: "venta",
          quantity: line.quantity,
          unitCostCents: line.unitCostCents,
          reference: folio,
          note: "Salida por venta registrada",
          createdAt: safeSoldAt,
        })),
      );

      return sale;
    });

    await registrar({
      user,
      negocioId,
      accion: "venta_registrada",
      detalle:
        `Venta ${folio} · ${lines.length} producto(s) · ` +
        `${lines.reduce((s, l) => s + l.quantity, 0)} unidades · pago: ${metodoPago}` +
        (surchargePercent > 0 ? ` · recargo ${surchargePercent}%` : ""),
      entidad: "venta",
      entidadId: created.id,
      importeCents: total,
    });

    const result: SaleRow = {
      id: created.id,
      folio: created.folio,
      customerName: created.customerName,
      paymentMethod: created.paymentMethod,
      subtotalCents: created.subtotalCents,
      discountCents: created.discountCents,
      surchargePercent: created.surchargePercent,
      surchargeCents: created.surchargeCents,
      totalCents: created.totalCents,
      costCents: created.costCents,
      profitCents: created.profitCents,
      note: created.note,
      soldAt: created.soldAt.toISOString(),
      sellerName: created.sellerName,
      itemCount: lines.length,
    };
    return ok(result, 201);
  });
}
