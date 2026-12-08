import { randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { and, asc, eq, gt, lt, ne } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/bootstrap";
import { deviceSessions, users, type User } from "@/db/schema";
import { verifyPassword } from "@/lib/password";

/**
 * ACCESO POR APARATO
 * ==================
 * Cada aparato (la computadora del negocio, tu celular, una tablet…) recibe
 * su propia llave al escribir la contraseña. La llave se guarda en ese
 * aparato y dura 30 días.
 *
 * Esto significa que si alguien entra por el WiFi desde otro teléfono, el
 * sistema le pedirá la contraseña aunque en la computadora ya esté abierto.
 */

const LLAVE = "almacen_llave";
const DIAS = 30;

/* ------------------------------ Contraseñas ------------------------------ */

export { hashPassword, verifyPassword } from "@/lib/password";

/* -------------------------------- Aparato -------------------------------- */

/** Nombre legible del aparato, sacado del navegador. */
function nombreAparato(userAgent: string | null): string {
  const ua = userAgent ?? "";
  if (/iPhone/i.test(ua)) return "iPhone";
  if (/iPad/i.test(ua)) return "iPad";
  if (/Android/i.test(ua)) return "Teléfono Android";
  if (/Windows/i.test(ua)) return "Computadora Windows";
  if (/Macintosh/i.test(ua)) return "Mac";
  if (/Linux/i.test(ua)) return "Computadora Linux";
  return "Aparato";
}

/**
 * La llave viaja en una cookie del propio sitio. Si la página se abre por
 * HTTPS (vista previa) hay que marcarla de forma especial para que el
 * navegador no la bloquee.
 */
async function opcionesCookie() {
  const cabeceras = await headers();
  const protocolo = (cabeceras.get("x-forwarded-proto") ?? "http")
    .split(",")[0]
    .trim()
    .toLowerCase();

  return protocolo === "https"
    ? { sameSite: "none" as const, secure: true, partitioned: true }
    : { sameSite: "lax" as const, secure: false, partitioned: false };
}

/* --------------------------------- Sesión -------------------------------- */

/** Entrega una llave nueva a este aparato. */
export async function createSession(
  userId: number,
  opciones?: { temporal?: boolean },
): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const cabeceras = await headers();

  /*
   * La cuenta de supervisión usa una sesión TEMPORAL:
   *  - dura pocas horas en la base de datos,
   *  - y la llave del navegador se borra al cerrarlo.
   * Así no queda guardada ni se descubre por accidente.
   */
  const temporal = opciones?.temporal === true;
  const expira = temporal
    ? new Date(Date.now() + 6 * 3600000)
    : new Date(Date.now() + DIAS * 86400000);

  await db.insert(deviceSessions).values({
    token,
    userId,
    device: temporal ? "—" : nombreAparato(cabeceras.get("user-agent")),
    expiresAt: expira,
  });

  const almacen = await cookies();
  almacen.set({
    name: LLAVE,
    value: token,
    httpOnly: true,
    path: "/",
    // Sin fecha de caducidad = la llave desaparece al cerrar el navegador
    ...(temporal ? {} : { expires: expira }),
    ...(await opcionesCookie()),
  });

  // Limpieza de llaves vencidas
  await db.delete(deviceSessions).where(lt(deviceSessions.expiresAt, new Date()));

  return token;
}

/** Cierra la sesión SOLO en este aparato. */
export async function destroySession(): Promise<void> {
  const almacen = await cookies();
  const token = almacen.get(LLAVE)?.value;
  if (token) {
    await db.delete(deviceSessions).where(eq(deviceSessions.token, token));
  }
  almacen.delete(LLAVE);
}

/** Cierra la sesión en TODOS los aparatos. */
export async function destroyAllSessions(): Promise<void> {
  await db.delete(deviceSessions);
  const almacen = await cookies();
  almacen.delete(LLAVE);
}

/** Devuelve al propietario si este aparato tiene una llave válida. */
export async function getSessionUser(): Promise<User | null> {
  try {
    await ensureSchema();
    const almacen = await cookies();
    const token = almacen.get(LLAVE)?.value;
    if (!token) return null;

    const filas = await db
      .select({ usuario: users })
      .from(deviceSessions)
      .innerJoin(users, eq(users.id, deviceSessions.userId))
      .where(
        and(
          eq(deviceSessions.token, token),
          gt(deviceSessions.expiresAt, new Date()),
        ),
      )
      .limit(1);

    return filas[0]?.usuario ?? null;
  } catch (error) {
    console.error("[almacén] no se pudo comprobar el acceso:", error);
    return null;
  }
}

/** Comprueba la contraseña de quien tiene la sesión abierta ahora. */
export async function confirmarContrasena(password: string): Promise<boolean> {
  const user = await getSessionUser();
  if (!user) return false;
  return verifyPassword(password, user.passwordHash);
}

/** ¿Ya se hizo la configuración inicial del negocio? */
export async function getInstalledOwner(): Promise<User | null> {
  try {
    await ensureSchema();
    const [owner] = await db
      .select()
      .from(users)
      .where(eq(users.role, "jefe"))
      .orderBy(asc(users.id))
      .limit(1);
    return owner ?? null;
  } catch (error) {
    console.error("[almacén] no se pudo leer la base de datos:", error);
    return null;
  }
}

/** Aparatos con sesión abierta ahora mismo. */
export async function listDevices() {
  const filas = await db
    .select({
      device: deviceSessions.device,
      createdAt: deviceSessions.createdAt,
    })
    .from(deviceSessions)
    .innerJoin(users, eq(users.id, deviceSessions.userId))
    // Las sesiones de supervisión no se muestran: son invisibles.
    .where(
      and(gt(deviceSessions.expiresAt, new Date()), ne(users.role, "admin")),
    )
    .orderBy(asc(deviceSessions.createdAt));
  return filas;
}
