import { guardarImagen } from "@/lib/imagenes";
import { fail, ok, withJefe } from "@/lib/api";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** Sube una foto (de producto o el logo del negocio). */
export async function POST(request: Request) {
  return withJefe(async () => {
    let formulario: FormData;
    try {
      formulario = await request.formData();
    } catch {
      return fail("No se recibió ninguna foto.");
    }

    const archivo = formulario.get("archivo");
    if (!(archivo instanceof File)) {
      return fail("No se recibió ninguna foto.");
    }

    const resultado = await guardarImagen(archivo);
    if (!resultado.ok) return fail(resultado.error);

    return ok({ nombre: resultado.nombre, url: `/api/imagenes/${resultado.nombre}` }, 201);
  });
}
