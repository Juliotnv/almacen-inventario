"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AyudaBoton } from "@/components/AyudaBoton";

type NavItem = {
  href: string;
  label: string;
  icon: ReactNode;
  soloJefe?: boolean;
  soloAdmin?: boolean;
};

function Icon({ path }: { path: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d={path} />
    </svg>
  );
}

const NAV: { section: string; items: NavItem[] }[] = [
  {
    section: "General",
    items: [
      {
        href: "/dashboard",
        label: "Panel",
        soloJefe: true,
        icon: <Icon path="M3 13h8V3H3v10Zm10 8h8V11h-8v10ZM3 21h8v-6H3v6ZM13 9h8V3h-8v6Z" />,
      },
      {
        href: "/ventas",
        label: "Ventas",
        icon: <Icon path="M3 3h2l2.4 12.3a2 2 0 0 0 2 1.7h7.7a2 2 0 0 0 2-1.6L21 8H6M9 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />,
      },
      {
        href: "/reportes",
        label: "Reportes",
        soloJefe: true,
        icon: <Icon path="M4 20V10m6 10V4m6 16v-7m5 7H3" />,
      },
    ],
  },
  {
    section: "Almacén",
    items: [
      {
        href: "/productos",
        label: "Productos",
        soloJefe: true,
        icon: <Icon path="m21 8-9-5-9 5 9 5 9-5Zm0 0v8l-9 5-9-5V8m9 5v8" />,
      },
      {
        href: "/inventario",
        label: "Movimientos",
        soloJefe: true,
        icon: <Icon path="M7 16V4m0 0L3 8m4-4 4 4m6 0v12m0 0 4-4m-4 4-4-4" />,
      },
      {
        href: "/categorias",
        label: "Categorías",
        soloJefe: true,
        icon: <Icon path="M3 7h18M3 12h18M3 17h10" />,
      },
      {
        href: "/proveedores",
        label: "Proveedores",
        soloJefe: true,
        icon: <Icon path="M17 20h5v-2a3 3 0 0 0-3-3h-1M9 20H2v-2a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v2Zm3-9a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm6 0a3 3 0 1 0 0-6" />,
      },
    ],
  },
  {
    section: "Supervisión",
    items: [
      {
        href: "/actividad",
        label: "Actividad",
        soloAdmin: true,
        icon: (
          <Icon path="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 9h6m-6 4h4" />
        ),
      },
    ],
  },
  {
    section: "Cuenta",
    items: [
      {
        href: "/red",
        label: "Usar en celular",
        soloJefe: true,
        icon: (
          <Icon path="M2 8.8a16 16 0 0 1 20 0M5 12.3a11 11 0 0 1 14 0M8.5 15.8a6 6 0 0 1 7 0M12 19.5h.01" />
        ),
      },
      {
        href: "/ajustes",
        label: "Ajustes",
        soloJefe: true,
        icon: (
          <Icon path="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8-3a8 8 0 0 1-.1 1.3l2 1.6-2 3.4-2.4-1a8 8 0 0 1-2.2 1.3L15 21H9l-.3-2.4a8 8 0 0 1-2.2-1.3l-2.4 1-2-3.4 2-1.6A8 8 0 0 1 4 12c0-.4 0-.9.1-1.3l-2-1.6 2-3.4 2.4 1c.7-.5 1.4-1 2.2-1.3L9 3h6l.3 2.4c.8.3 1.5.8 2.2 1.3l2.4-1 2 3.4-2 1.6c.1.4.1.9.1 1.3Z" />
        ),
      },
    ],
  },
];

export function AppShell({
  children,
  businessName,
  userName,
  role,
  logo,
}: {
  children: ReactNode;
  businessName: string;
  userName: string;
  role: string;
  logo?: string | null;
}) {
  const esAdmin = role === "admin";
  const esJefe = role === "jefe" || esAdmin;
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [online, setOnline] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      /* aunque falle, salimos igual */
    }
    router.replace("/entrar");
    router.refresh();
  }

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  const initials = userName
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const sidebar = (
    <div className="flex h-full flex-col gap-6 border-r border-slate-200 bg-white px-4 py-5">
      <div className="flex items-center gap-3 px-1">
        {logo ? (
          <Image
            src={`/api/imagenes/${logo}`}
            alt={businessName}
            width={40}
            height={40}
            unoptimized
            className="h-10 w-10 shrink-0 rounded-xl object-cover shadow-sm"
          />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 text-lg shadow-sm">
            🏬
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">
            {businessName}
          </p>
          <p className="text-[11px] text-slate-500">Almacen · Control de recursos</p>
        </div>
      </div>

      <Link
        href="/ventas/nueva"
        className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
        Registrar venta
      </Link>

      <nav className="flex-1 space-y-5 overflow-y-auto">
        {NAV.map((grupoOriginal) => {
          const group = {
            ...grupoOriginal,
            items: grupoOriginal.items.filter((item) => {
              if (item.soloAdmin) return esAdmin;
              return esJefe || !item.soloJefe;
            }),
          };
          if (group.items.length === 0) return null;
          return (
          <div key={group.section}>
            <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-[0.13em] text-slate-500">
              {group.section}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                        active
                          ? "bg-emerald-600 font-semibold text-white shadow-sm"
                          : "text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
          );
        })}
      </nav>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-emerald-700">
            {initials || "AD"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-slate-800">{userName}</p>
            <p className="truncate text-[10px] text-slate-500">
              {esAdmin
                ? "Supervisión"
                : esJefe
                  ? "Dueño del negocio"
                  : "Vendedor"}
            </p>
          </div>
          {esJefe ? (
            <Link
              href="/ajustes"
              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
              aria-label="Ajustes"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9l2.1 2.1m10 10 2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1" />
              </svg>
            </Link>
          ) : null}
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-white/80 px-2.5 py-1.5">
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${
              online ? "bg-emerald-400" : "bg-amber-400"
            }`}
          />
          <span className="text-[10px] leading-tight text-slate-500">
            {online
              ? "Equipo local · datos en este dispositivo"
              : "Sin internet · la app sigue funcionando"}
          </span>
        </div>
        <button
          onClick={logout}
          disabled={loggingOut}
          className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-700 transition hover:border-rose-500/40 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
        >
          {loggingOut ? "Saliendo…" : "Cerrar sesión"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        {sidebar}
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={() => setOpen(false)}
            role="presentation"
          />
          <div className="animate-fade-up absolute inset-y-0 left-0 w-72">
            {sidebar}
          </div>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 shadow-sm lg:hidden">
          <button
            onClick={() => setOpen(true)}
            className="rounded-lg border border-slate-300 p-2 text-slate-700"
            aria-label="Abrir menú"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <span className="truncate text-sm font-semibold text-slate-900">
            {businessName}
          </span>
          <Link
            href="/ventas/nueva"
            className="ml-auto rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
          >
            + Venta
          </Link>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-8 lg:pb-24">
          {children}
        </main>
      </div>

      {/* Botón "?" que explica la pantalla actual */}
      <AyudaBoton />
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
