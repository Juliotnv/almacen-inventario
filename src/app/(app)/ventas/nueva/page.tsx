import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { cards } from "@/db/schema";
import { requireUserYNegocio, esJefe } from "@/lib/session";
import { listProducts } from "@/lib/products";
import { NewSaleClient } from "./NewSaleClient";

export const dynamic = "force-dynamic";

export default async function NewSalePage() {
  const { user, negocioId } = await requireUserYNegocio();

  const [products, tarjetas] = await Promise.all([
    listProducts(negocioId),
    db
      .select({
        id: cards.id,
        label: cards.label,
        number: cards.number,
        isDefault: cards.isDefault,
      })
      .from(cards)
      .where(eq(cards.userId, negocioId))
      .orderBy(asc(cards.id)),
  ]);

  return (
    <NewSaleClient
      products={products.filter((product) => product.active)}
      currency={user.currency}
      cards={tarjetas}
      esJefe={esJefe(user)}
    />
  );
}
