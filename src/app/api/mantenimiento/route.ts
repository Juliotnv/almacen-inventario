import fs from "node:fs";
import path from "node:path";
import { and, eq, lt, sql } from "drizzle-orm";
import { db, embeddedDataDir, usingEmbeddedDatabase } from "@/db";
import { sales, stockMovements } from "@/db/schema";
import { fail, int, ok, str, withJefe } from "@/lib/api";
import { verifyPassword } from "@/lib/auth";
import { registrar } from "@/lib/auditoria";

export const dynamic = "force-dynamic";

/** Tamaño de una carpeta, en bytes. */
function pesoCarpeta(dir: string): number {
  let total = 0;
  try {
    for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
      const completo = path.join(dir, entrada.name);
      if (entrada.isDirectory()) total += pesoCarpeta(completo);
      else total += fs.statSync(completo).size;
    }
  } catch {
    /* si no se puede leer, devolvemos lo que llevamos */
  }
  return total;
}

function enMegas(bytes: number): string {
  if (bytes <= 0) return "—";
  const mb = bytes / (1024 * 1024);
  return mb < 1 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${mb.toFixed(1)} MB`;
}

/** Información de dónde viven los datos y cuánto ocupan. */
export async function GET() {
  return withJefe(async (_user, negocioId) => {
    const carpeta = usingEmbeddedDatabase ? embeddedDataDir() : null;
    const bytes = carpeta ? pesoCarpeta(carpeta) : 0;

    const [conteos] = (
      await db.execute(sql`
        select
          (select count(*)::int from sales where user_id = ${negocioId}) as ventas,
          (select count(*)::int from sale_items si
             join sales s on s.id = si.sale_id
            where s.user_id = ${negocioId}) as renglones,
          (select count(*)::int from stock_movements where user_id = ${negocioId}) as movimientos,
          (select to_char(min(sold_at), 'YYYY-MM-DD') from sales where user_id = ${negocioId}) as primera_venta
      `)
    ).rows as unknown as {
      ventas: number;
      renglones: number;
      movimientos: number;
      primera_venta: string | null;
    }[];

    return ok({
      almacenamiento: usingEmbeddedDatabase ? "incluida" : "postgresql",
      carpeta,
      tamano: enMegas(bytes),
      ventas: Number(conteos?.ventas ?? 0),
      renglones: Number(conteos?.renglones ?? 0),
      movimientos: Number(conteos?.movimientos ?? 0),
      primeraVenta: conteos?.primera_venta ?? null,
    });
  });
}

/** Borra ventas y movimientos anteriores a una fecha. */
export async function POST(request: Request) {
  return withJefe(async (user, negocioId) => {
    const body = await request.json();
    const password = str(body.password);
    const meses = int(body.meses, 0);

    if (!password) return fail("Escribe tu contraseña para confirmar.");
    if (!verifyPassword(password, user.passwordHash)) {
      return fail("Contraseña incorrecta. No se borró nada.", 401);
    }
    if (![6, 12, 24].includes(meses)) {
      return fail("Elige un período válido.");
    }

    const corte = new Date();
    corte.setMonth(corte.getMonth() - meses);

    // Los renglones de venta se borran solos (dependen de la venta).
    const ventasBorradas = await db
      .delete(sales)
      .where(and(eq(sales.userId, negocioId), lt(sales.soldAt, corte)))
      .returning({ id: sales.id });

    const movimientosBorrados = await db
      .delete(stockMovements)
      .where(
        and(
          eq(stockMovements.userId, negocioId),
          lt(stockMovements.createdAt, corte),
        ),
      )
      .returning({ id: stockMovements.id });

    // Recuperar el espacio en disco de la base incluida.
    try {
      await db.execute(sql`VACUUM`);
    } catch {
      /* no es crítico si no se puede */
    }

    await registrar({
      user,
      negocioId,
      accion: "datos_borrados",
      detalle: `Borró ${ventasBorradas.length} venta(s) y ${movimientosBorrados.length} movimiento(s) anteriores a ${corte.toISOString().slice(0, 10)}`,
    });

    return ok({
      ventas: ventasBorradas.length,
      movimientos: movimientosBorrados.length,
      desde: corte.toISOString().slice(0, 10),
    });
  });
}
