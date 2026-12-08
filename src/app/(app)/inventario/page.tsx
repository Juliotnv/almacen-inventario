import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { stockMovements } from "@/db/schema";
import { negocioDe, requireJefe } from "@/lib/session";
import { listProducts } from "@/lib/products";
import type { MovementRow } from "@/lib/types";
import { MovementsClient } from "./MovementsClient";

export const dynamic = "force-dynamic";

export default async function InventoryPage() {
  const user = await requireJefe();
  // El almacén pertenece al negocio, no a quien lo está mirando.
  const negocioId = negocioDe(user);

  const [rows, products] = await Promise.all([
    db
      .select()
      .from(stockMovements)
      .where(eq(stockMovements.userId, negocioId))
      .orderBy(desc(stockMovements.createdAt), desc(stockMovements.id))
      .limit(150),
    listProducts(negocioId),
  ]);

  const movements: MovementRow[] = rows.map((row) => ({
    id: row.id,
    productId: row.productId,
    productName: row.productName,
    type: row.type,
    quantity: row.quantity,
    unitCostCents: row.unitCostCents,
    reference: row.reference,
    note: row.note,
    createdAt: row.createdAt.toISOString(),
  }));

  return (
    <MovementsClient
      initialMovements={movements}
      products={products}
      currency={user.currency}
    />
  );
}
