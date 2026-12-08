import { db, usingEmbeddedDatabase } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSchema();
    await db.execute(sql`select 1`);
    return Response.json({
      ok: true,
      almacenamiento: usingEmbeddedDatabase ? "incluido" : "postgresql",
    });
  } catch (error) {
    console.error("[health]", error);
    return Response.json({ ok: false }, { status: 500 });
  }
}
