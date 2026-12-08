import { NextResponse, type NextRequest } from "next/server";

/**
 * PROTECCIÓN AL PUBLICAR EN INTERNET
 * ==================================
 * Cuando el Almacén se publica en internet (con un túnel o con una
 * dirección propia), esa dirección queda accesible para todo el mundo.
 *
 * La regla es sencilla y segura:
 *
 *   · Si la visita llega desde DENTRO (localhost o el WiFi del negocio)
 *     → el sistema funciona completo, como siempre.
 *
 *   · Si llega desde FUERA (cualquier dirección de internet)
 *     → solo se le enseña el catálogo. Ni siquiera ve la pantalla de acceso.
 *
 * Así da igual qué servicio uses (Cloudflare, ngrok, un dominio propio…):
 * queda protegido automáticamente.
 */

/** ¿La visita viene de la propia computadora o del WiFi del negocio? */
function esDeCasa(host: string): boolean {
  const limpio = host.split(":")[0].toLowerCase();

  if (
    limpio === "localhost" ||
    limpio === "127.0.0.1" ||
    limpio === "::1" ||
    limpio === "0.0.0.0" ||
    limpio.endsWith(".local") ||
    limpio.endsWith(".lan") ||
    limpio.endsWith(".home")
  ) {
    return true;
  }

  // Rangos de las redes caseras y de oficina
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(limpio)) return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(limpio)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(limpio)) return true;
  if (/^169\.254\.\d{1,3}\.\d{1,3}$/.test(limpio)) return true;

  // Entorno de vista previa de la plataforma (desarrollo)
  if (limpio.endsWith(".e2b.app")) return true;

  return false;
}

/** Lo único que puede ver alguien de internet. */
function esPublico(ruta: string): boolean {
  return (
    ruta === "/catalogo" ||
    ruta.startsWith("/catalogo/") ||
    ruta.startsWith("/api/imagenes/") ||
    ruta === "/icon.svg" ||
    ruta === "/favicon.ico" ||
    ruta === "/api/health"
  );
}

export default function proxy(request: NextRequest) {
  const host = request.headers.get("host") ?? "";

  // Desde el negocio no se toca nada.
  if (esDeCasa(host)) return NextResponse.next();

  // El dueño puede abrir el sistema completo desde fuera si lo necesita.
  if (process.env.ALMACEN_TUNEL_COMPLETO === "1") return NextResponse.next();

  const ruta = request.nextUrl.pathname;

  /*
   * Las otras sucursales entran por aquí con su clave. Si la traen bien,
   * pueden usar el sistema completo aunque estén en otra ciudad.
   */
  if (ruta === "/api/sucursal" || ruta === "/sucursal-error") {
    return NextResponse.next();
  }

  const claveEsperada = process.env.ALMACEN_CLAVE_SUCURSAL;
  if (claveEsperada) {
    const claveDelAparato = request.cookies.get("almacen_sucursal")?.value;
    if (claveDelAparato && claveDelAparato === claveEsperada) {
      return NextResponse.next();
    }
  }

  if (esPublico(ruta)) return NextResponse.next();

  // Las peticiones de datos se cortan en seco.
  if (ruta.startsWith("/api/")) {
    return NextResponse.json(
      { error: "No disponible desde internet." },
      { status: 404 },
    );
  }

  // El resto ni revela que existe: se manda al catálogo.
  const destino = request.nextUrl.clone();
  destino.pathname = "/catalogo";
  return NextResponse.redirect(destino);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
