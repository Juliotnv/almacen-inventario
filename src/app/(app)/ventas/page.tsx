import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { sales } from "@/db/schema";
import { requireUserYNegocio, esJefe } from "@/lib/session";
import type { SaleRow } from "@/lib/types";
import { SalesClient } from "./SalesClient";

export const dynamic = "force-dynamic";

export default async function SalesPage() {
  const { user, negocioId } = await requireUserYNegocio();

  const since = new Date();
  since.setDate(since.getDate() - 45);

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
    .where(and(eq(sales.userId, negocioId), gte(sales.soldAt, since)))
    .orderBy(desc(sales.soldAt))
    .limit(300);

  const initial: SaleRow[] = rows.map((row) => ({
    ...row,
    soldAt: row.soldAt.toISOString(),
    itemCount: Number(row.itemCount ?? 0),
  }));

  return (
    <SalesClient
      initialSales={initial}
      currency={user.currency}
      esJefe={esJefe(user)}
    />
  );
}
