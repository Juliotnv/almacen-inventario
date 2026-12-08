import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ToastProvider } from "@/components/toast";
import "./globals.css";

export const metadata: Metadata = {
  // El nombre de la aplicación es "Almacen".
  // El nombre del negocio (el que escribe el dueño) se muestra dentro,
  // en el menú lateral y en los reportes.
  title: {
    default: "Almacen",
    template: "%s · Almacen",
  },
  applicationName: "Almacen",
  description:
    "Control de almacén, ventas y ganancias para tu negocio. Funciona en esta computadora, sin internet.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen text-slate-900 antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
