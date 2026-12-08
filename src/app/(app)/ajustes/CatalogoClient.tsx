"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Field, Input, Textarea } from "@/components/ui";
import { useToast } from "@/components/toast";

export type AjustesCatalogo = {
  catalogEnabled: boolean;
  catalogShowStock: boolean;
  catalogPhone: string | null;
  catalogMessage: string | null;
};

/**
 * Publicar el catálogo en internet.
 * Es la única parte del sistema que puede ver gente de fuera, y viene
 * apagada de fábrica.
 */
export function CatalogoClient({ inicial }: { inicial: AjustesCatalogo }) {
  const router = useRouter();
  const { push } = useToast();

  const [activo, setActivo] = useState(inicial.catalogEnabled);
  const [mostrarStock, setMostrarStock] = useState(inicial.catalogShowStock);
  const [telefono, setTelefono] = useState(inicial.catalogPhone ?? "");
  const [mensaje, setMensaje] = useState(inicial.catalogMessage ?? "");
  const [guardando, setGuardando] = useState(false);
  const [publicables, setPublicables] = useState<number | null>(null);
  const [direccion, setDireccion] = useState("");

  // Publicación en internet
  const [tunel, setTunel] = useState<{
    activo: boolean;
    url: string | null;
    modo: string | null;
    tieneDireccionFija: boolean;
    dominioFijo: string | null;
  } | null>(null);
  const [publicando, setPublicando] = useState(false);
  const [errorTunel, setErrorTunel] = useState<string | null>(null);
  const [verAvanzado, setVerAvanzado] = useState(false);
  const [token, setToken] = useState("");
  const [dominio, setDominio] = useState("");
  const [guardandoFija, setGuardandoFija] = useState(false);

  async function leerTunel() {
    try {
      const respuesta = await fetch("/api/tunel");
      if (respuesta.ok) {
        const datos = await respuesta.json();
        setTunel(datos);
        setDominio(datos.dominioFijo ?? "");
      }
    } catch {
      /* sin importancia */
    }
  }

  async function encender() {
    setPublicando(true);
    setErrorTunel(null);
    try {
      const respuesta = await fetch("/api/tunel", { method: "POST" });
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        setErrorTunel(datos.error ?? "No se pudo publicar.");
        return;
      }
      setTunel((previo) => ({ ...(previo ?? {}), ...datos }));
      push("¡Listo! Ya puedes compartir la dirección.");
    } catch {
      setErrorTunel("No se pudo conectar con el servidor.");
    } finally {
      setPublicando(false);
    }
  }

  async function apagar() {
    setPublicando(true);
    try {
      await fetch("/api/tunel", { method: "DELETE" });
      await leerTunel();
      push("El catálogo ya no se ve desde internet.");
    } catch {
      push("No se pudo apagar.", "error");
    } finally {
      setPublicando(false);
    }
  }

  async function guardarDireccionFija() {
    setGuardandoFija(true);
    setErrorTunel(null);
    try {
      const respuesta = await fetch("/api/tunel", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, dominio }),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) {
        setErrorTunel(datos.error ?? "No se pudo guardar.");
        return;
      }
      setToken("");
      await leerTunel();
      push(
        datos.tieneDireccionFija
          ? "Dirección fija guardada. Vuelve a publicar para usarla."
          : "Dirección fija eliminada.",
      );
    } catch {
      setErrorTunel("No se pudo conectar con el servidor.");
    } finally {
      setGuardandoFija(false);
    }
  }

  useEffect(() => {
    setDireccion(`${window.location.origin}/catalogo`);
    void leerTunel();
    (async () => {
      try {
        const respuesta = await fetch("/api/catalogo");
        if (respuesta.ok) {
          const datos = await respuesta.json();
          setPublicables(Number(datos.publicables ?? 0));
        }
      } catch {
        /* sin importancia */
      }
    })();
  }, []);

  async function guardar(nuevoActivo?: boolean) {
    const encendido = nuevoActivo ?? activo;
    setGuardando(true);
    try {
      const respuesta = await fetch("/api/catalogo", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          catalogEnabled: encendido,
          catalogShowStock: mostrarStock,
          catalogPhone: telefono,
          catalogMessage: mensaje,
        }),
      });
      if (!respuesta.ok) {
        push("No se pudo guardar.", "error");
        return;
      }
      setActivo(encendido);
      push(
        encendido
          ? "Catálogo publicado. Ya se puede compartir el enlace."
          : "Catálogo apagado. Nadie de fuera puede verlo.",
      );
      router.refresh();
    } catch {
      push("No se pudo conectar con el servidor.", "error");
    } finally {
      setGuardando(false);
    }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(direccion);
      push("Enlace copiado.");
    } catch {
      push("No se pudo copiar. Selecciónalo a mano.", "error");
    }
  }

  return (
    <Card className="p-5 lg:col-span-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-slate-900">
            Catálogo para clientes
          </h2>
          <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-slate-600">
            Una página de <strong>solo lectura</strong> con tus productos y
            precios, que puede ver cualquiera sin contraseña. Útil para
            compartir por WhatsApp o pegar el QR en el mostrador.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void guardar(!activo)}
          disabled={guardando}
          className={`relative h-7 w-12 shrink-0 rounded-full transition ${
            activo ? "bg-emerald-600" : "bg-slate-300"
          } disabled:opacity-50`}
          aria-label={activo ? "Apagar catálogo" : "Publicar catálogo"}
        >
          <span
            className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
              activo ? "left-6" : "left-1"
            }`}
          />
        </button>
      </div>

      {!activo ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-medium text-slate-800">
            El catálogo está apagado
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Nadie de fuera puede ver nada. Enciéndelo con el botón de arriba si
            quieres publicar tus productos.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-700">
              Enlace del catálogo
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 break-all rounded-lg bg-white px-3 py-2 font-mono text-xs text-slate-900 ring-1 ring-emerald-200">
                {direccion}
              </code>
              <Button size="sm" variant="outline" onClick={copiar}>
                Copiar
              </Button>
              <a
                href="/catalogo"
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100"
              >
                Ver cómo queda
              </a>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-emerald-800">
              {publicables !== null ? (
                <>
                  Se publicarán <strong>{publicables} producto(s)</strong>: los
                  que están activos y tienen precio de venta.{" "}
                </>
              ) : null}
              Esta dirección solo funciona dentro de tu WiFi.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Teléfono de contacto"
              hint="Sale como botón para llamar. Déjalo vacío si no lo quieres."
            >
              <Input
                value={telefono}
                onChange={(evento) => setTelefono(evento.target.value)}
                placeholder="5312 3456"
              />
            </Field>

            <Field label="Mostrar cuántas unidades quedan">
              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                <input
                  type="checkbox"
                  checked={mostrarStock}
                  onChange={(evento) => setMostrarStock(evento.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-emerald-600"
                />
                <span className="text-xs leading-snug text-slate-600">
                  Si lo dejas apagado solo dirá{" "}
                  <strong className="text-slate-800">Disponible</strong> o{" "}
                  <strong className="text-slate-800">Agotado</strong>.
                </span>
              </label>
            </Field>
          </div>

          <Field
            label="Mensaje para tus clientes"
            hint="Horario, dirección, formas de pago… Sale arriba del catálogo."
          >
            <Textarea
              rows={2}
              value={mensaje}
              onChange={(evento) => setMensaje(evento.target.value)}
              placeholder="Abierto de 8am a 6pm. Aceptamos efectivo y transferencia."
            />
          </Field>

          <div className="flex justify-end">
            <Button onClick={() => void guardar()} loading={guardando}>
              Guardar cambios
            </Button>
          </div>

          {/* ---------- Publicar en internet ---------- */}
          <div className="rounded-xl border border-violet-200 bg-violet-50 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-violet-900">
                  🌐 Verlo desde fuera del WiFi
                </p>
                <p className="mt-0.5 max-w-lg text-xs leading-relaxed text-violet-800">
                  La dirección de arriba <strong>solo funciona en tu WiFi</strong>.
                  Para que tus clientes lo vean desde su casa o sus datos
                  móviles, activa esto.
                </p>
              </div>

              {tunel?.activo ? (
                <Button
                  variant="outline"
                  onClick={() => void apagar()}
                  loading={publicando}
                >
                  Desactivar
                </Button>
              ) : (
                <button
                  type="button"
                  onClick={() => void encender()}
                  disabled={publicando}
                  className="shrink-0 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-500 disabled:opacity-60"
                >
                  {publicando ? "Activando…" : "🌐 Activar para internet"}
                </button>
              )}
            </div>

            {publicando && !tunel?.activo ? (
              <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs text-violet-800">
                Preparando la conexión… La primera vez descarga un componente
                de unos 40 MB, puede tardar un par de minutos.
              </p>
            ) : null}

            {errorTunel ? (
              <p className="mt-3 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {errorTunel}
              </p>
            ) : null}

            {tunel?.activo && tunel.url ? (
              <div className="mt-3 rounded-xl border border-emerald-300 bg-white p-3">
                <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-700">
                  ✅ Activo · comparte esta dirección
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <code className="min-w-0 flex-1 break-all rounded-lg bg-emerald-50 px-3 py-2 font-mono text-sm font-semibold text-emerald-900">
                    {tunel.url}/catalogo
                  </code>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      void navigator.clipboard
                        .writeText(`${tunel.url}/catalogo`)
                        .then(() => push("Dirección copiada."))
                        .catch(() => push("Cópiala a mano.", "error"));
                    }}
                  >
                    Copiar
                  </Button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Mira nuestros productos: ${tunel.url}/catalogo`,
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                  >
                    Enviar por WhatsApp
                  </a>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
                  {tunel.modo === "fijo" ? (
                    <>
                      Es tu <strong>dirección fija</strong>: siempre será la
                      misma.
                    </>
                  ) : (
                    <>
                      Funciona mientras el Almacen esté abierto.{" "}
                      <strong>Esta dirección cambia</strong> cada vez que la
                      activas. Si la quieres siempre igual, mira abajo.
                    </>
                  )}
                </p>
              </div>
            ) : null}

            {/* ---------- Dirección fija ---------- */}
            <button
              type="button"
              onClick={() => setVerAvanzado((previo) => !previo)}
              className="mt-3 text-xs font-medium text-violet-700 underline-offset-2 hover:underline"
            >
              {tunel?.tieneDireccionFija
                ? `Dirección fija: ${tunel.dominioFijo} · cambiar`
                : "¿Quieres una dirección que no cambie nunca? →"}
            </button>

            {verAvanzado ? (
              <div className="mt-2 rounded-xl border border-violet-200 bg-white p-3">
                <p className="text-xs leading-relaxed text-slate-700">
                  Con una <strong>cuenta gratis de Cloudflare</strong> puedes
                  tener una dirección propia y permanente, por ejemplo{" "}
                  <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">
                    catalogo.tunegocio.com
                  </code>
                  . Necesitas un dominio (unos 10 USD al año).
                </p>

                <div className="mt-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5">
                  <p className="text-[11px] font-semibold text-amber-900">
                    ⚠️ Importante si compraste el dominio en Hostinger, GoDaddy,
                    Namecheap…
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-amber-800">
                    El dominio puede comprarse donde sea, pero{" "}
                    <strong>Cloudflare tiene que administrarlo</strong> (es
                    gratis). Para eso hay que cambiar los «nameservers» donde lo
                    compraste. Sin ese paso, el paso 3 de abajo no te dejará
                    continuar.
                  </p>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-amber-800">
                    <strong>No necesitas comprar hosting</strong>: la aplicación
                    corre en esta computadora. Solo el dominio.
                  </p>
                </div>

                <ol className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-slate-600">
                  <li>
                    <strong>1.</strong> Crea una cuenta gratis en{" "}
                    <a
                      href="https://dash.cloudflare.com/sign-up"
                      target="_blank"
                      rel="noreferrer"
                      className="text-violet-700 underline"
                    >
                      dash.cloudflare.com
                    </a>{" "}
                    → «Add a domain» → escribe tu dominio → plan <em>Free</em>
                  </li>
                  <li>
                    <strong>2.</strong> Cloudflare te dará{" "}
                    <strong>2 nameservers</strong> (algo como{" "}
                    <code className="rounded bg-slate-100 px-1 font-mono">
                      lia.ns.cloudflare.com
                    </code>
                    ). Cópialos y pégalos en Hostinger, en{" "}
                    <em>Dominios → DNS/Nameservers → Cambiar nameservers</em>.
                    Tarda de minutos a unas horas en activarse.
                  </li>
                  <li>
                    <strong>3.</strong> Cuando el dominio salga como{" "}
                    <em>Active</em>, entra a{" "}
                    <a
                      href="https://one.dash.cloudflare.com"
                      target="_blank"
                      rel="noreferrer"
                      className="text-violet-700 underline"
                    >
                      one.dash.cloudflare.com
                    </a>{" "}
                    → Networks → Tunnels → <em>Create a tunnel</em> →{" "}
                    <em>Cloudflared</em> → ponle un nombre
                  </li>
                  <li>
                    <strong>4.</strong> Copia el <strong>token</strong> que te
                    muestra (empieza por «ey…»)
                  </li>
                  <li>
                    <strong>5.</strong> En <em>Public hostname</em>: subdominio{" "}
                    <code className="rounded bg-slate-100 px-1 font-mono">
                      catalogo
                    </code>
                    , tu dominio, tipo <em>HTTP</em> y URL{" "}
                    <code className="rounded bg-slate-100 px-1 font-mono">
                      localhost:{typeof window !== "undefined"
                        ? window.location.port || "3000"
                        : "3000"}
                    </code>
                  </li>
                  <li>
                    <strong>6.</strong> Pega aquí abajo el token y tu dirección,
                    guarda, y pulsa <strong>Activar para internet</strong>
                  </li>
                </ol>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field label="Tu dirección">
                    <Input
                      value={dominio}
                      onChange={(evento) => setDominio(evento.target.value)}
                      placeholder="catalogo.tunegocio.com"
                    />
                  </Field>
                  <Field label="Token de Cloudflare">
                    <Input
                      type="password"
                      value={token}
                      onChange={(evento) => setToken(evento.target.value)}
                      placeholder={
                        tunel?.tieneDireccionFija ? "(ya guardado)" : "eyJhIjoi…"
                      }
                    />
                  </Field>
                </div>

                <div className="mt-2 flex flex-wrap justify-end gap-2">
                  {tunel?.tieneDireccionFija ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setToken("");
                        setDominio("");
                        void guardarDireccionFija();
                      }}
                    >
                      Quitar dirección fija
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    onClick={() => void guardarDireccionFija()}
                    loading={guardandoFija}
                  >
                    Guardar
                  </Button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
            <p className="text-sm font-medium text-sky-900">
              🔒 Qué ven y qué NO ven tus clientes
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">
                  Sí ven
                </p>
                <ul className="mt-1 space-y-0.5 text-xs text-sky-900">
                  <li>• Nombre del producto</li>
                  <li>• Precio de venta</li>
                  <li>• Categoría</li>
                  <li>• Si hay o no hay</li>
                </ul>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">
                  Nunca ven
                </p>
                <ul className="mt-1 space-y-0.5 text-xs text-sky-900">
                  <li>• Lo que te costó</li>
                  <li>• Tus ganancias</li>
                  <li>• Tus ventas</li>
                  <li>• Tus proveedores</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
