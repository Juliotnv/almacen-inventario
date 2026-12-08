import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ensureSchema } from "@/db/bootstrap";

export const dynamic = "force-dynamic";

/**
 * PUERTA DE ENTRADA DE LAS SUCURSALES
 * ===================================
 * Las tiendas secundarias abren esta dirección con su clave:
 *
 *     https://direccion-de-la-tienda-1/api/sucursal?clave=XXXX
 *
 * Si la clave es correcta, este aparato queda marcado como "sucursal
 * autorizada" y desde ese momento usa el sistema completo por internet,
 * igual que si estuviera en la tienda principal.
 */
export async function GET(request: Request) {
  try {
    await ensureSchema();
    const url = new URL(request.url);
    const enviada = (url.searchParams.get("clave") ?? "").trim();

    const [negocio] = await db
      .select({ branchKey: users.branchKey })
      .from(users)
      .where(eq(users.role, "jefe"))
      .limit(1);

    const esperada = negocio?.branchKey ?? null;

    if (!esperada || !enviada || enviada !== esperada) {
      const destino = new URL("/sucursal-error", url.origin);
      return Response.redirect(destino, 303);
    }

    // La sucursal queda autorizada en este aparato durante un año.
    const seguro =
      (request.headers.get("x-forwarded-proto") ?? "http")
        .split(",")[0]
        .trim()
        .toLowerCase() === "https";

    const partes = [
      `almacen_sucursal=${enviada}`,
      "Path=/",
      "HttpOnly",
      `Max-Age=${365 * 24 * 3600}`,
      seguro ? "SameSite=None" : "SameSite=Lax",
      seguro ? "Secure" : "",
      seguro ? "Partitioned" : "",
    ].filter(Boolean);

    return new Response(null, {
      status: 303,
      headers: {
        Location: new URL("/entrar", url.origin).toString(),
        "Set-Cookie": partes.join("; "),
      },
    });
  } catch (error) {
    console.error("[sucursal]", error);
    return Response.redirect(new URL("/sucursal-error", request.url), 303);
  }
}
