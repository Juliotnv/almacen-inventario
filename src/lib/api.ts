import { getSessionUser } from "@/lib/auth";
import type { User } from "@/db/schema";

export function ok<T>(data: T, init?: number) {
  return Response.json(data as object, { status: init ?? 200 });
}

export function fail(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

/** El almacén siempre pertenece al jefe. */
export function negocioDe(user: User): number {
  return user.role === "jefe" ? user.id : (user.ownerId ?? user.id);
}

function mandaEnElNegocio(user: User): boolean {
  return user.role === "jefe" || user.role === "admin";
}

async function sesion(): Promise<
  { tipo: "ok"; user: User } | { tipo: "error"; respuesta: Response }
> {
  let user: User | null = null;
  try {
    user = await getSessionUser();
  } catch (error) {
    console.error("[api:sesión]", error);
    return {
      tipo: "error",
      respuesta: fail("No se pudo leer la base de datos local.", 500),
    };
  }
  if (!user) {
    return {
      tipo: "error",
      respuesta: fail("Tu sesión terminó. Vuelve a entrar con tu contraseña.", 401),
    };
  }
  return { tipo: "ok", user };
}

async function ejecutar(
  user: User,
  handler: (user: User, negocioId: number) => Promise<Response>,
): Promise<Response> {
  try {
    return await handler(user, negocioDe(user));
  } catch (error) {
    const causa =
      error instanceof Error && error.cause instanceof Error
        ? error.cause.message
        : null;
    const message =
      error instanceof Error ? error.message : "Error inesperado del servidor";
    console.error("[api]", message, causa ? `\n  causa: ${causa}` : "");
    return fail(causa ?? message, 500);
  }
}

/** Para rutas que puede usar cualquiera con sesión (jefe o trabajador). */
export async function withUser(
  handler: (user: User, negocioId: number) => Promise<Response>,
): Promise<Response> {
  const s = await sesion();
  if (s.tipo === "error") return s.respuesta;
  return ejecutar(s.user, handler);
}

/** Para rutas que solo puede usar el jefe (costos, productos, reportes…). */
export async function withJefe(
  handler: (user: User, negocioId: number) => Promise<Response>,
): Promise<Response> {
  const s = await sesion();
  if (s.tipo === "error") return s.respuesta;
  if (!mandaEnElNegocio(s.user)) {
    return fail(
      "Solo el dueño del negocio puede hacer esto. Pídeselo a él.",
      403,
    );
  }
  return ejecutar(s.user, handler);
}

/** Solo la cuenta de supervisión (registro de actividad). */
export async function withAdmin(
  handler: (user: User, negocioId: number) => Promise<Response>,
): Promise<Response> {
  const s = await sesion();
  if (s.tipo === "error") return s.respuesta;
  if (s.user.role !== "admin") {
    return fail("Solo la cuenta de supervisión puede ver esto.", 403);
  }
  return ejecutar(s.user, handler);
}

/** Compatibilidad con el código anterior. */
export const withOwner = withJefe;

export function str(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);
  return fallback;
}

export function num(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value.replace(",", "."));
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function int(value: unknown, fallback = 0): number {
  return Math.round(num(value, fallback));
}

export function bool(value: unknown, fallback = true): boolean {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
}
