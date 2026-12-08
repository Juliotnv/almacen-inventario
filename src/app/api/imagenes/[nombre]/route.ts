import fs from "node:fs";
import { rutaSegura, tipoDeArchivo } from "@/lib/imagenes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ nombre: string }> };

/**
 * Entrega una foto guardada.
 * Es pública a propósito: el catálogo que ven los clientes las necesita.
 */
export async function GET(_request: Request, { params }: Ctx) {
  const { nombre } = await params;
  const ruta = rutaSegura(nombre);

  if (!ruta) {
    return new Response("No encontrada", { status: 404 });
  }

  try {
    const contenido = fs.readFileSync(ruta);
    return new Response(new Uint8Array(contenido), {
      headers: {
        "Content-Type": tipoDeArchivo(nombre),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("No encontrada", { status: 404 });
  }
}
