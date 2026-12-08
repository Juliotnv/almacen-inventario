import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLog } from "@/db/schema";
import { ok, str, withAdmin } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Registro de actividad. Solo lo consulta la cuenta de supervisión. */
export async function GET(request: Request) {
  return withAdmin(async () => {
    const url = new URL(request.url);
    const persona = str(url.searchParams.get("persona"));
    const accion = str(url.searchParams.get("accion"));
    const desde = str(url.searchParams.get("desde"));
    const hasta = str(url.searchParams.get("hasta"));
    const limite = Math.min(Number(url.searchParams.get("limite") ?? 300), 1000);

    const filtros = [];
    if (persona) filtros.push(eq(auditLog.userName, persona));
    if (accion) filtros.push(eq(auditLog.action, accion));
    if (desde) filtros.push(gte(auditLog.createdAt, new Date(`${desde}T00:00:00`)));
    if (hasta) {
      const fin = new Date(`${hasta}T00:00:00`);
      fin.setDate(fin.getDate() + 1);
      filtros.push(lt(auditLog.createdAt, fin));
    }

    const filas = await db
      .select()
      .from(auditLog)
      .where(filtros.length > 0 ? and(...filtros) : undefined)
      .orderBy(desc(auditLog.createdAt), desc(auditLog.id))
      .limit(limite);

    const personas = await db
      .select({ nombre: auditLog.userName })
      .from(auditLog)
      .groupBy(auditLog.userName);

    const [resumen] = (
      await db.execute(sql`
        select
          count(*)::int as total,
          count(*) filter (where created_at >= date_trunc('day', now()))::int as hoy,
          count(*) filter (where action = 'venta_cancelada')::int as cancelaciones
        from audit_log
      `)
    ).rows as unknown as { total: number; hoy: number; cancelaciones: number }[];

    return ok({
      registros: filas.map((f) => ({
        id: f.id,
        userName: f.userName,
        userRole: f.userRole,
        action: f.action,
        entity: f.entity,
        description: f.description,
        amountCents: f.amountCents,
        createdAt: f.createdAt.toISOString(),
      })),
      personas: personas.map((p) => p.nombre).sort((a, b) => a.localeCompare(b)),
      resumen: {
        total: Number(resumen?.total ?? 0),
        hoy: Number(resumen?.hoy ?? 0),
        cancelaciones: Number(resumen?.cancelaciones ?? 0),
      },
    });
  });
}
