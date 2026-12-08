import { and, asc, eq, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { cards, products, sales, stockMovements, users } from "@/db/schema";
import { listDevices } from "@/lib/auth";
import { esAdmin, negocioDe, requireJefe } from "@/lib/session";
import { SettingsClient } from "./SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireJefe();
  const negocioId = negocioDe(user);

  // Los ajustes del catálogo son del negocio (del jefe), no de quien mira.
  const [negocio] = await db
    .select()
    .from(users)
    .where(eq(users.id, negocioId))
    .limit(1);

  const [productCount] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.userId, user.id));
  const [saleCount] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(sales)
    .where(eq(sales.userId, user.id));
  const [movementCount] = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(stockMovements)
    .where(eq(stockMovements.userId, user.id));

  const [tarjetas, aparatos, trabajadores] = await Promise.all([
    db.select().from(cards).where(eq(cards.userId, user.id)).orderBy(asc(cards.id)),
    listDevices(),
    /*
     * La supervisión ve también al dueño (para poder cambiarle la clave).
     * El dueño solo ve a sus vendedores.
     */
    db
      .select({
        id: users.id,
        name: users.name,
        role: users.role,
        active: users.active,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(
        esAdmin(user)
          ? and(
              ne(users.role, "admin"),
              or(eq(users.id, negocioId), eq(users.ownerId, negocioId)),
            )
          : and(eq(users.ownerId, user.id), eq(users.role, "trabajador")),
      )
      .orderBy(asc(users.role), asc(users.name)),
  ]);

  return (
    <SettingsClient
      user={{
        name: user.name,
        businessName: user.businessName,
        currency: user.currency,
        hasPassword: Boolean(user.passwordHash),
        logoImage: negocio?.logoImage ?? null,
        createdAt: user.createdAt.toISOString(),
      }}
      stats={{
        products: Number(productCount?.value ?? 0),
        sales: Number(saleCount?.value ?? 0),
        movements: Number(movementCount?.value ?? 0),
      }}
      esAdmin={esAdmin(user)}
      catalogo={{
        catalogEnabled: negocio?.catalogEnabled ?? false,
        catalogShowStock: negocio?.catalogShowStock ?? false,
        catalogPhone: negocio?.catalogPhone ?? null,
        catalogMessage: negocio?.catalogMessage ?? null,
      }}
      tarjetas={tarjetas}
      trabajadores={trabajadores.map((t) => ({
        ...t,
        createdAt: t.createdAt.toISOString(),
      }))}
      aparatos={aparatos.map((a) => ({
        device: a.device,
        createdAt: a.createdAt.toISOString(),
      }))}
    />
  );
}
