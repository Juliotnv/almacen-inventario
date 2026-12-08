import type { NextConfig } from "next";

/**
 * `output: "standalone"` genera un servidor autónomo en `.next/standalone`,
 * necesario para empaquetar la app de escritorio con Electron.
 * Solo se activa al compilar la versión de Windows (BUILD_DESKTOP=1).
 */
const isDesktopBuild = process.env.BUILD_DESKTOP === "1";

const nextConfig: NextConfig = {
  // PGlite y pg incluyen binarios/WASM: deben cargarse en tiempo de
  // ejecución y no meterse dentro del paquete compilado.
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  ...(isDesktopBuild ? { output: "standalone" as const } : {}),
};

export default nextConfig;
