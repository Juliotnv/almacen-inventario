"use client";

import Image from "next/image";
import { useMemo, useState } from "react";

type Item = {
  id: number;
  name: string;
  unit: string;
  precio: string;
  disponible: boolean;
  stock: number | null;
  categoria: string;
  color: string;
  foto: string | null;
};

/**
 * Buscador del catálogo público.
 * Todo se filtra en el propio teléfono: no se piden más datos al servidor.
 */
export function CatalogoBuscador({
  items,
  categorias,
}: {
  items: Item[];
  categorias: string[];
}) {
  const [texto, setTexto] = useState("");
  const [categoria, setCategoria] = useState("");
  const [soloDisponibles, setSoloDisponibles] = useState(false);

  const visibles = useMemo(() => {
    const busqueda = texto.trim().toLowerCase();
    return items.filter((item) => {
      if (categoria && item.categoria !== categoria) return false;
      if (soloDisponibles && !item.disponible) return false;
      if (busqueda && !item.name.toLowerCase().includes(busqueda)) return false;
      return true;
    });
  }, [items, texto, categoria, soloDisponibles]);

  const porCategoria = useMemo(() => {
    const mapa = new Map<string, Item[]>();
    for (const item of visibles) {
      const lista = mapa.get(item.categoria) ?? [];
      lista.push(item);
      mapa.set(item.categoria, lista);
    }
    return [...mapa.entries()];
  }, [visibles]);

  return (
    <>
      <div className="card sticky top-3 z-10 mb-4 p-3">
        <input
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          placeholder="Buscar un producto…"
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-500"
          aria-label="Buscar producto"
        />

        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setCategoria("")}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              categoria === ""
                ? "bg-emerald-600 text-white"
                : "border border-slate-300 bg-white text-slate-700"
            }`}
          >
            Todo
          </button>
          {categorias.map((nombre) => (
            <button
              key={nombre}
              onClick={() => setCategoria(nombre)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                categoria === nombre
                  ? "bg-emerald-600 text-white"
                  : "border border-slate-300 bg-white text-slate-700"
              }`}
            >
              {nombre}
            </button>
          ))}
          <button
            onClick={() => setSoloDisponibles((previo) => !previo)}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              soloDisponibles
                ? "bg-slate-800 text-white"
                : "border border-slate-300 bg-white text-slate-700"
            }`}
          >
            Solo disponibles
          </button>
        </div>
      </div>

      {visibles.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-3xl">🔍</p>
          <p className="mt-2 text-sm font-medium text-slate-900">
            No encontramos ese producto
          </p>
          <button
            onClick={() => {
              setTexto("");
              setCategoria("");
              setSoloDisponibles(false);
            }}
            className="mt-3 text-xs font-medium text-emerald-700 underline-offset-2 hover:underline"
          >
            Ver todo el catálogo
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {porCategoria.map(([nombreCategoria, lista]) => (
            <section key={nombreCategoria}>
              <h2 className="mb-2 flex items-center gap-2 px-1 text-sm font-semibold text-slate-700">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: lista[0].color }}
                />
                {nombreCategoria}
                <span className="text-xs font-normal text-slate-500">
                  ({lista.length})
                </span>
              </h2>

              <ul className="card divide-y divide-slate-200 overflow-hidden">
                {lista.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-3 px-4 py-3"
                  >
                    {item.foto ? (
                      <Image
                        src={`/api/imagenes/${item.foto}`}
                        alt={item.name}
                        width={56}
                        height={56}
                        unoptimized
                        className="h-14 w-14 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-lg text-slate-400">
                        📦
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        por {item.unit}
                        {item.stock !== null && item.disponible
                          ? ` · quedan ${item.stock}`
                          : ""}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-base font-semibold text-slate-900">
                        {item.precio}
                      </p>
                      {item.disponible ? (
                        <span className="text-[11px] font-medium text-emerald-700">
                          Disponible
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-rose-600">
                          Agotado
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
