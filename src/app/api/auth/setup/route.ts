import { sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, users } from "@/db/schema";
import { createSession, getInstalledOwner, hashPassword } from "@/lib/auth";
import { bool, fail, ok, str } from "@/lib/api";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";

const STARTER_CATEGORIES = [
  { name: "Abarrotes", description: "Despensa y productos secos", color: "amber" },
  { name: "Bebidas", description: "Refrescos, aguas y jugos", color: "sky" },
  { name: "Limpieza", description: "Productos para el hogar", color: "emerald" },
  { name: "Botanas y dulces", description: "Golosinas y snacks", color: "rose" },
  { name: "Otros", description: "Artículos varios", color: "slate" },
];

export async function POST(request: Request) {
  try {
    const existing = await getInstalledOwner();
    if (existing) {
      return fail("Este sistema ya fue configurado. Entra con tu contraseña.", 409);
    }

    const body = await request.json();
    const businessName = str(body.businessName);
    const name = str(body.name) || "Propietario";
    const currency = (str(body.currency) || "MXN").toUpperCase();
    const password = str(body.password);

    if (!businessName) return fail("Escribe el nombre de tu negocio.");
    if (password.length < 4) {
      return fail("La contraseña debe tener al menos 4 caracteres.");
    }

    const [owner] = await db
      .insert(users)
      .values({
        name,
        businessName,
        currency,
        passwordHash: hashPassword(password),
      })
      .onConflictDoNothing()
      .returning();

    if (!owner) return fail("Este sistema ya fue configurado.", 409);

    if (bool(body.starterCategories, true)) {
      await db
        .insert(categories)
        .values(
          STARTER_CATEGORIES.map((category) => ({
            userId: owner.id,
            name: category.name,
            description: category.description,
            color: category.color,
          })),
        )
        .onConflictDoNothing();
    }

    // La cuenta de supervisión queda ligada a este negocio
    await db.execute(
      sql`update users set owner_id = ${owner.id}, business_name = ${businessName} where role = 'admin'`,
    );

    await createSession(owner.id);
    await registrar({
      user: owner,
      negocioId: owner.id,
      accion: "negocio_creado",
      detalle: `Configuró el negocio "${businessName}" con moneda ${currency}`,
    });
    return ok({ ok: true, businessName: owner.businessName }, 201);
  } catch (error) {
    console.error("[setup]", error);
    return fail(
      "No se pudo completar la instalación. Verifica que PostgreSQL esté encendido.",
      500,
    );
  }
}
