<div align="center">

**Español** · [English](README.en.md)

# 🏬 Almacén · Inventario, ventas y ganancias para pequeños negocios

**Sistema completo para controlar el almacén, los costos, los precios y las ganancias. Funciona sin internet, trae su propia base de datos y se instala con un doble clic.**

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-PGlite%20%7C%20externo-4169E1?logo=postgresql&logoColor=white)
![Drizzle ORM](https://img.shields.io/badge/Drizzle-ORM-C5F74F?logo=drizzle&logoColor=black)
![Electron](https://img.shields.io/badge/Electron-escritorio-47848F?logo=electron&logoColor=white)

</div>

---

## ¿Qué es?

Una aplicación web **full-stack** pensada para mipymes y tiendas: registra productos, entradas y salidas del almacén, ventas, proveedores y categorías, y calcula **las ganancias del día, del mes y del año**. Se usa desde la computadora del negocio o desde el celular por el WiFi, y puede publicar un **catálogo público** para los clientes.

## Funciones principales

| Módulo | Qué permite |
|---|---|
| 📊 **Panel** | Ventas, costos y ganancias con gráficos por día, mes y año. |
| 📦 **Productos e inventario** | Altas con foto, código, costo y precio; movimientos de entrada y salida con historial. |
| 🧾 **Ventas** | Ventas con varios productos, descuento automático del stock y cobro por QR de **Transfermóvil**. |
| 🏷️ **Categorías y proveedores** | Organización del catálogo y datos de contacto de cada proveedor. |
| 📈 **Reportes** | Resúmenes de ventas y ganancias listos para revisar. |
| 👥 **Usuarios y roles** | Cuenta *admin*, *jefe* y trabajadores, con acceso por aparato (cada teléfono o PC tiene su propia llave). |
| 🕵️ **Registro de actividad** | Auditoría de todo lo que pasa: quién, qué y cuándo. |
| 🌐 **Catálogo público** | Página para clientes que se puede publicar en internet con un túnel de Cloudflare. |
| 🏪 **Sucursales** | Varias tiendas trabajando sobre los mismos datos. |
| 💾 **Mantenimiento** | Tamaño de la base, limpieza de datos antiguos y respaldo. |

## Tecnologías

- **Next.js 16 (App Router)** + **React 19** + **TypeScript** — interfaz y API en un mismo proyecto.
- **Tailwind CSS 4** para los estilos.
- **Drizzle ORM** sobre **PostgreSQL**: por defecto usa **PGlite** (PostgreSQL compilado a WebAssembly, incluido en la app); si se define `DATABASE_URL`, usa un servidor PostgreSQL externo.
- **Electron + electron-builder** para generar el instalador `.exe` de Windows.
- **Cloudflare Tunnel** para publicar el catálogo sin abrir puertos.
- Contraseñas cifradas con **scrypt** y sesiones por aparato guardadas en la base de datos.

## Arquitectura en un vistazo

```mermaid
flowchart LR
    subgraph Clientes
        PC[PC del negocio]
        Cel[Celular por WiFi]
        Web[Cliente en internet]
    end
    PC & Cel --> PX{proxy.ts<br/>¿dentro o fuera?}
    Web -->|Cloudflare Tunnel| PX
    PX -->|dentro / sucursal con clave| APP[Páginas Next.js<br/>panel, ventas, inventario…]
    PX -->|fuera| CAT[Solo /catalogo]
    APP --> API[Rutas /api/*<br/>validación + roles]
    CAT --> API
    API --> ORM[Drizzle ORM]
    ORM --> DB[(PGlite incluido<br/>o PostgreSQL externo)]
```

Explicación completa, modelo de datos y flujos: **[docs/ARQUITECTURA.md](docs/ARQUITECTURA.md)**.

## Cómo verla funcionando

### Opción 1 · Windows, sin conocimientos técnicos

1. Instala **Node.js 20 o superior** desde [nodejs.org](https://nodejs.org) (botón LTS) y reinicia la PC.
2. Descarga este repositorio con **Code → Download ZIP** y descomprímelo (por ejemplo en `C:\Almacen`).
3. Doble clic en **`INSTALAR.bat`**. Al terminar aparece el icono **Almacen** en el Escritorio.
4. Abre el icono; la primera vez te pide crear la contraseña del dueño.

La guía paso a paso, con solución de problemas, está en **[GUIA-DE-INSTALACION.md](GUIA-DE-INSTALACION.md)**.

### Opción 2 · Desarrolladores

```bash
git clone https://github.com/Juliotnv/almacen-inventario.git
cd almacen-inventario
npm install
npm run dev
```

Abre <http://localhost:3000>. Los datos se guardan en `datos-almacen/` (PGlite). Para usar un PostgreSQL propio, crea un archivo `.env` con `DATABASE_URL=postgresql://usuario:clave@host:5432/base`.

| Comando | Para qué |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga automática. |
| `npm run build` y `npm start` | Versión optimizada. |
| `npm run typecheck` | Comprobación de tipos de TypeScript. |
| `npm run lint` | Revisión de estilo con ESLint. |
| `CREAR-INSTALADOR-EXE.bat` | Instalador de Windows con Electron. |

## Estructura del proyecto

```
src/
├── app/
│   ├── (app)/           # Páginas privadas: dashboard, inventario, productos, ventas, reportes…
│   ├── api/             # API REST: products, sales, movements, suppliers, auth, sucursales…
│   ├── catalogo/        # Catálogo público para clientes
│   ├── entrar/          # Inicio de sesión
│   └── bienvenida/      # Primer arranque
├── components/          # Interfaz reutilizable: AppShell, gráficos, QR de cobro, subida de fotos
├── db/                  # Esquema Drizzle, conexión (PGlite o PostgreSQL) y creación de tablas
├── lib/                 # Autenticación, consultas, dinero, auditoría, túnel, Transfermóvil
└── proxy.ts             # Decide qué puede ver una visita según venga de dentro o de internet
escritorio/              # Empaquetado de escritorio con Electron
*.bat                    # Instalación, arranque y publicación en Windows con doble clic
```

## Seguridad

Contraseñas con scrypt, sesiones por aparato con caducidad, roles, registro de actividad y bloqueo automático de todo lo que no sea el catálogo cuando la visita llega desde internet. Detalles y recomendaciones en **[SECURITY.md](SECURITY.md)**.

## Autor

Desarrollado por **[@Juliotnv](https://github.com/Juliotnv)**. Proyecto personal; todos los derechos reservados.
