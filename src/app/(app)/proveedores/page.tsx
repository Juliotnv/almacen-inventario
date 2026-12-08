import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { suppliers } from "@/db/schema";
import { negocioDe, requireJefe } from "@/lib/session";
import { SuppliersClient } from "./SuppliersClient";

export const dynamic = "force-dynamic";

export default async function SuppliersPage() {
  const user = await requireJefe();
  // El almacén pertenece al negocio, no a quien lo está mirando.
  const negocioId = negocioDe(user);

/*
 * OJO con las subconsultas correlacionadas:
 * si aquí se escribe ${tabla.columna}, Drizzle genera solo "columna" sin
 * decir de qué tabla, y PostgreSQL la confunde con la columna del mismo
 * nombre de la subconsulta. Por eso el nombre de la tabla va escrito
 * completo a mano.
 */
  const rows = await db
    .select({
      id: suppliers.id,
      name: suppliers.name,
      contactName: suppliers.contactName,
      phone: suppliers.phone,
      email: suppliers.email,
      address: suppliers.address,
      notes: suppliers.notes,
      productCount: sql<number>`(select count(*)::int from products p where p.supplier_id = suppliers.id)`,
      stockValue: sql<number>`(select coalesce(sum(p.stock * p.cost_cents),0)::bigint from products p where p.supplier_id = suppliers.id)`,
    })
    .from(suppliers)
    .where(eq(suppliers.userId, negocioId))
    .orderBy(asc(suppliers.name));

  return (
    <SuppliersClient
      initialSuppliers={rows.map((row) => ({
        ...row,
        productCount: Number(row.productCount ?? 0),
        stockValue: Number(row.stockValue ?? 0),
      }))}
      currency={user.currency}
    />
  );
}
