# Seguridad

## Medidas incluidas

- **Contraseñas cifradas** con scrypt y sal aleatoria; la comparación es de tiempo constante.
- **Sesión por aparato:** cada PC o teléfono recibe su propia llave al escribir la contraseña; caduca a los 30 días y se guarda en la base de datos, no en el navegador.
- **Roles** (admin, jefe, trabajadores) y **registro de actividad** de todas las acciones.
- **Filtro de origen (`src/proxy.ts`):** desde internet solo se ve el catálogo; el resto de la API responde 404 y las páginas redirigen al catálogo.
- **Sucursales con clave:** solo entran al sistema completo si traen la clave `ALMACEN_CLAVE_SUCURSAL`.
- La dirección de una base de datos compartida **nunca se muestra con su contraseña**.
- Los datos del negocio (`datos-almacen/`), los archivos `.env` y los instaladores **no se suben al repositorio** (`.gitignore`).

## Recomendaciones de uso

- Usa una contraseña de **al menos 8 caracteres** (la app acepta desde 4).
- Publica en internet **solo con Cloudflare Tunnel** (como explica la guía), no abriendo puertos del router: el filtro de `proxy.ts` decide por el nombre de dominio de la visita, y un puerto abierto directamente permitiría a alguien hacerse pasar por una visita local.
- No actives `ALMACEN_TUNEL_COMPLETO=1` salvo que lo necesites y por poco tiempo.
- Haz **respaldo semanal** de la carpeta `datos-almacen/`.

## Configuración sensible

| Variable | Uso | Dónde va |
|---|---|---|
| `DATABASE_URL` | PostgreSQL externo | Archivo `.env` (no se sube) |
| `ALMACEN_CLAVE_SUCURSAL` | Clave de las sucursales | Archivo `.env` o variables del sistema |
| `ALMACEN_DATA_DIR` | Carpeta de datos de PGlite | Opcional |

`drizzle.config.json` trae una dirección de ejemplo para desarrollo local (`postgres:postgres@127.0.0.1`); no es una credencial real.

## Reportar un problema de seguridad

Si encuentras una vulnerabilidad, **no abras un issue público**. Escribe al autor desde su perfil de GitHub o usa **Security → Report a vulnerability** en este repositorio.
