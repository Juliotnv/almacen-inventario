import type { Metadata } from "next";
import Image from "next/image";
import { and, asc, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { ensureSchema } from "@/db/bootstrap";
import { getInstalledOwner } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import { COLOR_DOTS } from "@/lib/types";
import { CatalogoBuscador } from "./CatalogoBuscador";

export const dynamic = "force-dynamic";

/**
 * CATÁLOGO PÚBLICO
 * ================
 * La única página que puede ver cualquiera SIN contraseña.
 *
 * Muestra solo: nombre, categoría y precio de venta.
 * NUNCA muestra: costos, ganancias, proveedores, ventas ni existencias
 * exactas (salvo que el dueño lo active, y aun así solo dice si hay o no).
 */

export async function generateMetadata(): Promise<Metadata> {
  const owner = await getInstalledOwner();
  const nombre = owner?.businessName ?? "Catálogo";
  return {
    title: `${nombre} · Catálogo`,
    description: `Productos y precios de ${nombre}.`,
  };
}

export default async function CatalogoPage() {
  await ensureSchema();
  const owner = await getInstalledOwner();

  // Si no hay negocio o el catálogo está apagado, no se enseña nada.
  if (!owner || !owner.catalogEnabled) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div className="card max-w-md p-8 text-center">
          <p className="text-4xl">🔒</p>
          <h1 className="mt-3 text-lg font-semibold text-slate-900">
            Catálogo no disponible
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Este catálogo no está publicado en este momento.
          </p>
        </div>
      </main>
    );
  }

  const filas = await db
    .select({
      id: products.id,
      name: products.name,
      unit: products.unit,
      priceCents: products.priceCents,
      stock: products.stock,
      description: products.description,
      image: products.image,
      categoryName: categories.name,
      categoryColor: categories.color,
    })
    .from(products)
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(
      and(
        eq(products.userId, owner.id),
        eq(products.active, true),
        // Solo se publica lo que tiene precio puesto
        gt(products.priceCents, 0),
      ),
    )
    .orderBy(asc(categories.name), asc(products.name));

  const items = filas.map((f) => ({
    id: f.id,
    name: f.name,
    unit: f.unit,
    precio: formatMoney(f.priceCents, owner.currency),
    disponible: f.stock > 0,
    stock: owner.catalogShowStock ? f.stock : null,
    categoria: f.categoryName ?? "Otros",
    foto: f.image,
    color: COLOR_DOTS[f.categoryColor ?? "slate"] ?? "#64748b",
  }));

  const categoriasUnicas = [...new Set(items.map((i) => i.categoria))].sort(
    (a, b) => a.localeCompare(b),
  );

  return (
    <main className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-4xl px-4 py-8 text-center sm:py-10">
          {owner.logoImage ? (
            <Image
              src={`/api/imagenes/${owner.logoImage}`}
              alt={owner.businessName}
              width={80}
              height={80}
              unoptimized
              priority
              className="mx-auto mb-3 h-20 w-20 rounded-2xl object-cover shadow-sm"
            />
          ) : (
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-2xl shadow-sm">
              🏬
            </div>
          )}
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            {owner.businessName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Nuestros productos y precios
          </p>

          {owner.catalogMessage ? (
            <p className="mx-auto mt-4 max-w-xl rounded-xl bg-emerald-50 px-4 py-3 text-sm leading-relaxed text-emerald-900 ring-1 ring-inset ring-emerald-200">
              {owner.catalogMessage}
            </p>
          ) : null}

          {owner.catalogPhone ? (
            <a
              href={`tel:${owner.catalogPhone.replace(/\s/g, "")}`}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500"
            >
              📞 Llamar: {owner.catalogPhone}
            </a>
          ) : null}
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 py-6">
        {items.length === 0 ? (
          <div className="card p-10 text-center">
            <p className="text-4xl">📦</p>
            <p className="mt-3 text-base font-medium text-slate-900">
              Todavía no hay productos publicados
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Vuelve a consultar más tarde.
            </p>
          </div>
        ) : (
          <CatalogoBuscador items={items} categorias={categoriasUnicas} />
        )}

        <p className="mt-8 text-center text-[11px] leading-relaxed text-slate-500">
          Los precios pueden cambiar sin previo aviso. Consulta la
          disponibilidad antes de venir.
        </p>
      </div>
    </main>
  );
}
