import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, products, suppliers } from "@/db/schema";
import type { ProductRow } from "@/lib/types";

export async function listProducts(userId: number): Promise<ProductRow[]> {
  return db
    .select({
      id: products.id,
      sku: products.sku,
      name: products.name,
      description: products.description,
      categoryId: products.categoryId,
      categoryName: categories.name,
      categoryColor: categories.color,
      supplierId: products.supplierId,
      supplierName: suppliers.name,
      unit: products.unit,
      costCents: products.costCents,
      priceCents: products.priceCents,
      stock: products.stock,
      minStock: products.minStock,
      location: products.location,
      image: products.image,
      active: products.active,
    })
    .from(products)
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .leftJoin(suppliers, eq(suppliers.id, products.supplierId))
    .where(eq(products.userId, userId))
    .orderBy(products.name);
}
