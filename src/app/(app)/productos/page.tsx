import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, suppliers } from "@/db/schema";
import { negocioDe, requireJefe } from "@/lib/session";
import { listProducts } from "@/lib/products";
import { ProductsClient } from "./ProductsClient";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const user = await requireJefe();
  // El almacén pertenece al negocio, no a quien lo está mirando.
  const negocioId = negocioDe(user);

  const [items, cats, sups] = await Promise.all([
    listProducts(negocioId),
    db
      .select({
        id: categories.id,
        name: categories.name,
        description: categories.description,
        color: categories.color,
      })
      .from(categories)
      .where(eq(categories.userId, negocioId))
      .orderBy(asc(categories.name)),
    db
      .select({ id: suppliers.id, name: suppliers.name })
      .from(suppliers)
      .where(eq(suppliers.userId, negocioId))
      .orderBy(asc(suppliers.name)),
  ]);

  return (
    <ProductsClient
      initialProducts={items}
      categories={cats}
      suppliers={sups}
      currency={user.currency}
    />
  );
}
