import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import https from "node:https";
import { spawn, type ChildProcess } from "node:child_process";

/**
 * PUBLICAR EN INTERNET
 * ====================
 * Crea una dirección web pública que apunta a este Almacén, para que los
 * clientes vean el catálogo desde cualquier lugar (no solo desde el WiFi).
 *
 * Hay dos modos:
 *
 *  1. RÁPIDO (sin cuenta): dirección tipo algo.trycloudflare.com que CAMBIA
 *     cada vez que se enciende. Sirve para probar o compartir un rato.
 *
 *  2. FIJO (con código de Cloudflare): dirección propia y siempre la misma,
 *     por ejemplo catalogo.minegocio.com. Requiere una cuenta gratis.
 */

type Estado = {
  activo: boolean;
  url: string | null;
  modo: "rapido" | "fijo" | null;
  iniciadoEn: string | null;
  error: string | null;
  descargando: boolean;
};

type Memoria = NodeJS.Process & {
  __almacenTunel?: {
    proceso: ChildProcess | null;
    url: string | null;
    modo: "rapido" | "fijo" | null;
    iniciadoEn: Date | null;
    error: string | null;
    descargando: boolean;
  };
};

const memoria = process as Memoria;

function datos() {
  if (!memoria.__almacenTunel) {
    memoria.__almacenTunel = {
      proceso: null,
      url: null,
      modo: null,
      iniciadoEn: null,
      error: null,
      descargando: false,
    };
  }
  return memoria.__almacenTunel;
}

/** Carpeta donde se guarda el conector. */
function carpetaConector(): string {
  const base =
    process.env.ALMACEN_DATA_DIR?.trim() ||
    path.join(os.homedir(), ".almacen");
  fs.mkdirSync(base, { recursive: true });
  return base;
}

export function rutaConector(): string {
  const nombre = process.platform === "win32" ? "cloudflared.exe" : "cloudflared";
  return path.join(carpetaConector(), nombre);
}

export function conectorInstalado(): boolean {
  return fs.existsSync(rutaConector());
}

function urlDescarga(): string {
  const base =
    "https://github.com/cloudflare/cloudflared/releases/latest/download/";
  if (process.platform === "win32") return `${base}cloudflared-windows-amd64.exe`;
  if (process.platform === "darwin") {
    return `${base}cloudflared-darwin-${process.arch === "arm64" ? "arm64" : "amd64"}.tgz`;
  }
  return `${base}cloudflared-linux-${process.arch === "arm64" ? "arm64" : "amd64"}`;
}

/** Descarga el conector (unos 40 MB), siguiendo redirecciones. */
export function descargarConector(): Promise<void> {
  const destino = rutaConector();
  const temporal = `${destino}.parcial`;

  return new Promise((resolver, rechazar) => {
    const archivo = fs.createWriteStream(temporal);

    const pedir = (url: string, saltos = 0) => {
      if (saltos > 6) {
        archivo.close();
        return rechazar(new Error("Demasiadas redirecciones."));
      }
      https
        .get(url, { headers: { "User-Agent": "Almacen" } }, (respuesta) => {
          const codigo = respuesta.statusCode ?? 0;
          if (codigo >= 300 && codigo < 400 && respuesta.headers.location) {
            respuesta.resume();
            return pedir(respuesta.headers.location, saltos + 1);
          }
          if (codigo !== 200) {
            archivo.close();
            return rechazar(new Error(`No se pudo descargar (código ${codigo}).`));
          }
          respuesta.pipe(archivo);
          archivo.on("finish", () => {
            archivo.close(() => {
              try {
                fs.renameSync(temporal, destino);
                if (process.platform !== "win32") fs.chmodSync(destino, 0o755);
                resolver();
              } catch (error) {
                rechazar(error as Error);
              }
            });
          });
        })
        .on("error", (error) => {
          archivo.close();
          try {
            fs.unlinkSync(temporal);
          } catch {
            /* nada */
          }
          rechazar(error);
        });
    };

    pedir(urlDescarga());
  });
}

export function estadoTunel(): Estado {
  const d = datos();
  return {
    activo: Boolean(d.proceso && !d.proceso.killed),
    url: d.url,
    modo: d.modo,
    iniciadoEn: d.iniciadoEn ? d.iniciadoEn.toISOString() : null,
    error: d.error,
    descargando: d.descargando,
  };
}

export function detenerTunel(): void {
  const d = datos();
  if (d.proceso && !d.proceso.killed) {
    try {
      d.proceso.kill();
    } catch {
      /* nada */
    }
  }
  d.proceso = null;
  d.url = null;
  d.modo = null;
  d.iniciadoEn = null;
  delete process.env.ALMACEN_DOMINIO_PUBLICO;
}

/**
 * Enciende la dirección pública.
 * Si se le pasa un `token` de Cloudflare, la dirección será fija.
 */
export async function iniciarTunel(opciones: {
  puerto: number;
  token?: string | null;
  dominioFijo?: string | null;
}): Promise<Estado> {
  const d = datos();

  if (d.proceso && !d.proceso.killed) return estadoTunel();

  d.error = null;

  if (!conectorInstalado()) {
    d.descargando = true;
    try {
      await descargarConector();
    } catch (error) {
      d.descargando = false;
      d.error =
        error instanceof Error
          ? `No se pudo descargar el conector: ${error.message}`
          : "No se pudo descargar el conector.";
      return estadoTunel();
    }
    d.descargando = false;
  }

  const usaToken = Boolean(opciones.token?.trim());
  const argumentos = usaToken
    ? ["tunnel", "--no-autoupdate", "run", "--token", opciones.token!.trim()]
    : [
        "tunnel",
        "--no-autoupdate",
        "--url",
        `http://localhost:${opciones.puerto}`,
      ];

  const proceso = spawn(rutaConector(), argumentos, {
    stdio: ["ignore", "pipe", "pipe"],
    detached: false,
  });

  d.proceso = proceso;
  d.modo = usaToken ? "fijo" : "rapido";
  d.iniciadoEn = new Date();
  d.url = null;

  // Con dirección fija ya sabemos cuál es desde el principio.
  if (usaToken && opciones.dominioFijo?.trim()) {
    const limpio = opciones.dominioFijo
      .trim()
      .replace(/^https?:\/\//, "")
      .replace(/\/+$/, "");
    d.url = `https://${limpio}`;
    process.env.ALMACEN_DOMINIO_PUBLICO = limpio;
  }

  const leer = (texto: unknown) => {
    const linea = String(texto);
    if (!d.url) {
      const encontrada = linea.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
      if (encontrada) {
        d.url = encontrada[0];
        process.env.ALMACEN_DOMINIO_PUBLICO = encontrada[0].replace(
          "https://",
          "",
        );
      }
    }
    if (/failed to|error=|ERR /i.test(linea) && !d.url) {
      d.error = "El conector tuvo un problema. Revisa tu conexión a internet.";
    }
  };

  proceso.stdout?.on("data", leer);
  proceso.stderr?.on("data", leer);
  proceso.on("exit", () => {
    if (d.proceso === proceso) {
      d.proceso = null;
      d.url = null;
      d.modo = null;
      d.iniciadoEn = null;
      delete process.env.ALMACEN_DOMINIO_PUBLICO;
    }
  });

  // Esperar hasta 40 s a que aparezca la dirección.
  const limite = Date.now() + 40000;
  while (!d.url && Date.now() < limite) {
    if (!d.proceso || d.proceso.killed) break;
    await new Promise((r) => setTimeout(r, 500));
  }

  if (!d.url) {
    detenerTunel();
    d.error =
      d.error ??
      "No se obtuvo la dirección pública. Revisa tu conexión a internet.";
  }

  return estadoTunel();
}
