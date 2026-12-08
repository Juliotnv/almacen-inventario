/**
 * Aplicación de escritorio (Windows / macOS / Linux)
 * -------------------------------------------------
 * Arranca el servidor de la aplicación en segundo plano y lo muestra
 * dentro de una ventana propia, como cualquier programa instalado.
 * El usuario nunca ve una terminal ni un navegador.
 */
const { app, BrowserWindow, Menu, shell, dialog, clipboard } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const net = require("node:net");
const https = require("node:https");
const { fork, spawn } = require("node:child_process");

const PORT = Number(process.env.ALMACEN_PORT || 4123);
const isDev = !app.isPackaged;

let mainWindow = null;
let serverProcess = null;

/* ------------------ Publicar el catálogo en internet ------------------ */
let tunelProceso = null;
let tunelUrl = null;

/** Dónde se guarda el conector que crea la dirección pública. */
function rutaConector() {
  const nombre = process.platform === "win32" ? "cloudflared.exe" : "cloudflared";
  return path.join(app.getPath("userData"), nombre);
}

/** Dirección de descarga del conector según el sistema. */
function urlConector() {
  const base =
    "https://github.com/cloudflare/cloudflared/releases/latest/download/";
  if (process.platform === "win32") return base + "cloudflared-windows-amd64.exe";
  if (process.platform === "darwin")
    return base + (process.arch === "arm64"
      ? "cloudflared-darwin-arm64.tgz"
      : "cloudflared-darwin-amd64.tgz");
  return base + "cloudflared-linux-amd64";
}

/** Descarga el conector la primera vez (siguiendo redirecciones). */
function descargarConector(destino) {
  return new Promise((resolve, reject) => {
    const archivo = fs.createWriteStream(destino);
    const pedir = (url, saltos = 0) => {
      if (saltos > 5) return reject(new Error("Demasiadas redirecciones."));
      https
        .get(url, { headers: { "User-Agent": "Almacen" } }, (respuesta) => {
          if (
            respuesta.statusCode >= 300 &&
            respuesta.statusCode < 400 &&
            respuesta.headers.location
          ) {
            respuesta.resume();
            return pedir(respuesta.headers.location, saltos + 1);
          }
          if (respuesta.statusCode !== 200) {
            return reject(new Error("No se pudo descargar (" + respuesta.statusCode + ")."));
          }
          respuesta.pipe(archivo);
          archivo.on("finish", () => archivo.close(() => resolve()));
        })
        .on("error", reject);
    };
    pedir(urlConector());
  });
}

/** Enciende la dirección pública del catálogo. */
async function publicarCatalogo() {
  if (tunelProceso) {
    mostrarDireccion();
    return;
  }

  const conector = rutaConector();

  if (!fs.existsSync(conector)) {
    const eleccion = dialog.showMessageBoxSync({
      type: "question",
      title: "Publicar catálogo",
      message: "Hay que descargar un componente (unos 40 MB)",
      detail:
        "Solo se descarga la primera vez. Necesitas conexión a internet.\n\n" +
        "¿Descargar ahora?",
      buttons: ["Descargar", "Cancelar"],
      defaultId: 0,
      cancelId: 1,
    });
    if (eleccion !== 0) return;

    try {
      await descargarConector(conector);
      if (process.platform !== "win32") fs.chmodSync(conector, 0o755);
    } catch (error) {
      dialog.showErrorBox(
        "No se pudo descargar",
        error.message + "\n\nRevisa tu conexión a internet e inténtalo de nuevo.",
      );
      try { fs.unlinkSync(conector); } catch { /* nada */ }
      return;
    }
  }

  tunelUrl = null;
  tunelProceso = spawn(
    conector,
    ["tunnel", "--url", "http://localhost:" + PORT, "--no-autoupdate"],
    { stdio: ["ignore", "pipe", "pipe"] },
  );

  const buscarUrl = (texto) => {
    const encontrada = String(texto).match(
      /https:\/\/[a-z0-9-]+\.trycloudflare\.com/,
    );
    if (encontrada && !tunelUrl) {
      tunelUrl = encontrada[0];
      buildMenu();
      mostrarDireccion();
    }
  };
  tunelProceso.stdout?.on("data", buscarUrl);
  tunelProceso.stderr?.on("data", buscarUrl);

  tunelProceso.on("exit", () => {
    tunelProceso = null;
    tunelUrl = null;
    buildMenu();
  });

  buildMenu();

  // Si en 45 segundos no hay dirección, algo falló.
  setTimeout(() => {
    if (tunelProceso && !tunelUrl) {
      dialog.showErrorBox(
        "No se pudo publicar",
        "No se obtuvo la dirección pública. Revisa tu conexión a internet " +
          "e inténtalo de nuevo.",
      );
      detenerPublicacion();
    }
  }, 45000);
}

function mostrarDireccion() {
  if (!tunelUrl) return;
  const enlace = tunelUrl + "/catalogo";
  const eleccion = dialog.showMessageBoxSync({
    type: "info",
    title: "Catálogo publicado",
    message: "Tus clientes ya pueden ver el catálogo",
    detail:
      "Comparte esta dirección:\n\n" +
      enlace +
      "\n\n" +
      "· Funciona mientras el Almacen esté abierto.\n" +
      "· Desde internet SOLO se ve el catálogo; el resto del sistema " +
      "queda bloqueado.\n" +
      "· La dirección cambia cada vez que la publicas.\n\n" +
      "Recuerda encender el catálogo en Ajustes → Catálogo para clientes.",
    buttons: ["Copiar dirección", "Abrir en el navegador", "Cerrar"],
    defaultId: 0,
  });
  if (eleccion === 0) clipboard.writeText(enlace);
  if (eleccion === 1) shell.openExternal(enlace);
}

function detenerPublicacion() {
  if (tunelProceso && !tunelProceso.killed) tunelProceso.kill();
  tunelProceso = null;
  tunelUrl = null;
  buildMenu();
}

/** Carpeta donde vive el servidor de Next.js ya compilado. */
function serverDir() {
  return isDev
    ? path.join(__dirname, "..", ".next", "standalone")
    : path.join(process.resourcesPath, "app", ".next", "standalone");
}

/**
 * Carpeta donde se guardan los datos del negocio.
 * Va en la carpeta personal del usuario de Windows, así no se pierde
 * al actualizar la aplicación y no requiere permisos de administrador.
 * Ejemplo: C:\Users\TuNombre\AppData\Roaming\Almacen\datos
 */
function dataDir() {
  const dir = path.join(app.getPath("userData"), "datos");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function waitForServer(port, timeoutMs = 40000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const socket = net.connect(port, "127.0.0.1");
      socket.once("connect", () => {
        socket.destroy();
        resolve();
      });
      socket.once("error", () => {
        socket.destroy();
        if (Date.now() - started > timeoutMs) {
          reject(new Error("El servidor no respondió a tiempo."));
        } else {
          setTimeout(attempt, 350);
        }
      });
    };
    attempt();
  });
}

function startServer() {
  const dir = serverDir();
  const entry = path.join(dir, "server.js");

  if (!fs.existsSync(entry)) {
    throw new Error(
      `No se encontró el servidor de la aplicación en:\n${entry}\n\n` +
        "Ejecuta primero: npm run build:desktop",
    );
  }

  serverProcess = fork(entry, [], {
    cwd: dir,
    stdio: ["ignore", "pipe", "pipe", "ipc"],
    env: {
      ...process.env,
      NODE_ENV: "production",
      PORT: String(PORT),
      // 0.0.0.0 permite entrar tambien desde el celular por WiFi
      // (menu lateral > "Usar en celular")
      HOSTNAME: "0.0.0.0",
      // Base incluida por defecto. Si el dueño configura una base
      // compartida desde Ajustes, la aplicación la usará en su lugar.
      ALMACEN_DB: "incluida",
      ALMACEN_DATA_DIR: dataDir(),
      DATABASE_URL: "",
    },
  });

  serverProcess.stdout?.on("data", (d) => console.log("[servidor]", String(d).trim()));
  serverProcess.stderr?.on("data", (d) => console.error("[servidor]", String(d).trim()));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    show: false,
    backgroundColor: "#05070d",
    autoHideMenuBar: true,
    title: "Almacen",
    icon: path.join(__dirname, "icono.png"),
    webPreferences: { contextIsolation: true, nodeIntegration: false },
  });

  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.loadURL(`http://127.0.0.1:${PORT}`);

  // Los enlaces externos se abren en el navegador del sistema
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function buildMenu() {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: "Archivo",
        submenu: [
          {
            label: "Recargar",
            accelerator: "CmdOrCtrl+R",
            click: () => mainWindow?.reload(),
          },
          { type: "separator" },
          { role: "quit", label: "Salir" },
        ],
      },
      {
        label: "Ver",
        submenu: [
          { role: "zoomIn", label: "Acercar" },
          { role: "zoomOut", label: "Alejar" },
          { role: "resetZoom", label: "Tamaño normal" },
          { type: "separator" },
          { role: "togglefullscreen", label: "Pantalla completa" },
        ],
      },
      {
        label: "Catálogo",
        submenu: [
          {
            label: tunelUrl
              ? "Ver la dirección pública"
              : "Publicar catálogo en internet…",
            click: () => void publicarCatalogo(),
          },
          {
            label: tunelProceso
              ? "Dejar de publicar"
              : "Dejar de publicar (no está activo)",
            enabled: Boolean(tunelProceso),
            click: () => {
              detenerPublicacion();
              dialog.showMessageBox({
                type: "info",
                title: "Catálogo",
                message: "Dejó de publicarse",
                detail: "La dirección pública ya no funciona.",
                buttons: ["Cerrar"],
              });
            },
          },
          { type: "separator" },
          {
            label: "¿Cómo funciona?",
            click: () =>
              dialog.showMessageBox({
                type: "info",
                title: "Publicar el catálogo",
                message: "Cómo enseñar tus productos por internet",
                detail:
                  "1. En el Almacen, entra a Ajustes → Catálogo para clientes " +
                  "y enciéndelo.\n\n" +
                  "2. Aquí, elige «Publicar catálogo en internet». Te dará una " +
                  "dirección web para compartir por WhatsApp.\n\n" +
                  "3. Mientras el Almacen esté abierto, esa dirección funciona.\n\n" +
                  "Tus clientes solo ven nombres, precios y si hay o no. " +
                  "Nunca ven tus costos, ganancias ni ventas.",
                buttons: ["Entendido"],
              }),
          },
        ],
      },
      {
        label: "Ayuda",
        submenu: [
          {
            label: "Abrir carpeta de mis datos",
            click: () => shell.openPath(dataDir()),
          },
          {
            label: "Acerca de",
            click: () =>
              dialog.showMessageBox({
                type: "info",
                title: "Almacen",
                message: "Almacen",
                detail:
                  "Control de almacén, ventas y ganancias.\n" +
                  "Base de datos incluida: no requiere instalar nada más.\n\n" +
                  `Tus datos están en:\n${dataDir()}\n\n` +
                  "Copia esa carpeta a una USB para tener un respaldo.",
                buttons: ["Cerrar"],
              }),
          },
        ],
      },
    ]),
  );
}

app.whenReady().then(async () => {
  buildMenu();
  try {
    startServer();
    await waitForServer(PORT);
    createWindow();
  } catch (error) {
    dialog.showErrorBox(
      "No se pudo iniciar el Almacén",
      `${error.message}\n\n` +
        "Intenta cerrar la aplicación por completo y volver a abrirla.",
    );
    app.quit();
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

function stopServer() {
  // Al cerrar la aplicación se corta también la dirección pública.
  if (tunelProceso && !tunelProceso.killed) {
    tunelProceso.kill();
    tunelProceso = null;
    tunelUrl = null;
  }
  if (serverProcess && !serverProcess.killed) {
    serverProcess.kill();
    serverProcess = null;
  }
}

app.on("window-all-closed", () => {
  stopServer();
  if (process.platform !== "darwin") app.quit();
});
app.on("before-quit", stopServer);
process.on("exit", stopServer);
