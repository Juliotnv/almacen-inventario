/**
 * Prepara los archivos de la aplicación antes de crear el instalador.
 * Copia el servidor compilado de Next.js dentro de la carpeta `app/`,
 * que es la que Electron empaqueta como recurso.
 *
 * Uso:  node preparar.js   (se ejecuta solo con `npm run dist`)
 */
const fs = require("node:fs");
const path = require("node:path");
const { execSync } = require("node:child_process");

const raiz = path.join(__dirname, "..");
const destino = path.join(__dirname, "app");
const standaloneOrigen = path.join(raiz, ".next", "standalone");
const standaloneDestino = path.join(destino, ".next", "standalone");

function log(mensaje) {
  console.log(`  ${mensaje}`);
}

function copiar(origen, dest) {
  if (!fs.existsSync(origen)) return false;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(origen, dest, { recursive: true });
  return true;
}

console.log("\n📦 Preparando la aplicación de escritorio...\n");

// 1. Borrar la copia anterior ANTES de compilar, para que no se empaquete
//    a sí misma y el instalador crezca sin control.
if (fs.existsSync(destino)) {
  fs.rmSync(destino, { recursive: true, force: true });
  log("Copia anterior eliminada.");
}

// 2. Compilar Next.js en modo autónomo si hace falta
if (!fs.existsSync(standaloneOrigen)) {
  log("Compilando la aplicación (esto tarda un poco)...");
  execSync("npm run build", {
    cwd: raiz,
    stdio: "inherit",
    env: { ...process.env, BUILD_DESKTOP: "1" },
  });
}

if (!fs.existsSync(standaloneOrigen)) {
  console.error(
    "\n❌ No se generó la carpeta .next/standalone.\n" +
      "   Ejecuta en la carpeta principal:  BUILD_DESKTOP=1 npm run build\n" +
      "   (en Windows:  set BUILD_DESKTOP=1 && npm run build)\n",
  );
  process.exit(1);
}

// 3. Copiar el servidor autónomo
copiar(standaloneOrigen, standaloneDestino);
log("Servidor de la aplicación copiado.");

// 4. Copiar los archivos estáticos y públicos donde el servidor los espera
if (copiar(path.join(raiz, ".next", "static"), path.join(standaloneDestino, ".next", "static"))) {
  log("Estilos e imágenes copiados.");
}
if (copiar(path.join(raiz, "public"), path.join(standaloneDestino, "public"))) {
  log("Carpeta pública copiada.");
}

// 5. Comprobar que la base de datos incluida (PGlite) viaje en el paquete
const pgliteEnStandalone = path.join(
  standaloneDestino,
  "node_modules",
  "@electric-sql",
  "pglite",
);
if (fs.existsSync(pgliteEnStandalone)) {
  log("Base de datos incluida (PGlite) empaquetada.");
} else {
  log("Copiando la base de datos incluida (PGlite)...");
  const origen = path.join(raiz, "node_modules", "@electric-sql", "pglite");
  if (!copiar(origen, pgliteEnStandalone)) {
    console.error(
      "\n❌ No se encontró @electric-sql/pglite.\n" +
        "   Ejecuta primero:  npm install\n",
    );
    process.exit(1);
  }
}

// La app de escritorio nunca usa PostgreSQL externo: Electron define
// ALMACEN_DB=incluida al arrancar, así que no se copia ningún .env.

console.log("\n✅ Listo. Ahora se generará el instalador de Windows.\n");
