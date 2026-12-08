
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { PropuestaCompra } from "../types";
import type { ProductoDisponible } from "../types/productoDisponible";

import { supabase } from "../lib/supabase";
import toast from "react-hot-toast";

import {
    Check,
    Package,
    Plus,
    Search,
    X,
    ChevronDown,
    ChevronUp,
} from "lucide-react";

type ProductoLista = {
    producto_id: number;
};

type Props = {
    open: boolean;
    onClose: () => void;
    productosEnLista: ProductoLista[];
    proveedorId: number | null;
    tipoLista: "general" | "proveedor";
    onAgregar: (producto: PropuestaCompra, cantidad: number) => void;
};

export default function ModalAgregarProductoListaCompra({
    open,
    onClose,
    productosEnLista,
    onAgregar,
    proveedorId,
    tipoLista,
}: Props) {
    const [productos, setProductos] = useState<PropuestaCompra[]>([]);
    const [busqueda, setBusqueda] = useState("");
    const [cargando, setCargando] = useState(false);
    const [indiceSeleccionado, setIndiceSeleccionado] = useState(0);

    const [productoSeleccionado, setProductoSeleccionado] =
        useState<PropuestaCompra | null>(null);

    const [cantidad, setCantidad] = useState("1");

    const inputBusquedaRef = useRef<HTMLInputElement>(null);
    const cantidadInputRef = useRef<HTMLInputElement>(null);
    const listaRef = useRef<HTMLDivElement>(null);

    const cargarProductos = useCallback(async () => {
        setCargando(true);

        try {
            const { data, error } = await supabase.rpc(
                "obtener_productos_para_lista_compra",
                {
                    p_proveedor_id:
                        tipoLista === "proveedor" ? proveedorId : null,
                }
            );

            if (error) throw error;

            const productosBase = (data ?? []) as ProductoDisponible[];

            const productosFormateados: PropuestaCompra[] =
                productosBase.map((producto) => ({
                    producto_id: producto.producto_id,
                    nombre: producto.nombre,
                    codigo_barras: producto.codigo_barras,
                    unidad_stock: producto.unidad_stock,
                    stock_actual: Number(producto.stock_actual),
                    stock_minimo:
                        producto.stock_minimo !== null
                            ? Number(producto.stock_minimo)
                            : null,
                    stock_objetivo: Number(
                        producto.stock_objetivo ?? 0
                    ),
                    factor_compra: Number(
                        producto.factor_compra ?? 1
                    ),
                    unidad_compra:
                        producto.unidad_compra ??
                        producto.unidad_stock,
                    proveedor_id: producto.proveedor_id ?? null,
                    proveedor_nombre:
                        producto.proveedor_nombre ?? null,
                    precio_ultimo:
                        producto.precio_ultimo !== null
                            ? Number(producto.precio_ultimo)
                            : null,
                    cantidad_sugerida: 0,
                }));

            setProductos(productosFormateados);
        } catch (error) {
            console.error("Error al cargar productos:", error);
            toast.error("Error al cargar productos");
            setProductos([]);
        } finally {
            setCargando(false);
        }
    }, [tipoLista, proveedorId]);

    useEffect(() => {
        if (!open) return;

        setBusqueda("");
        setIndiceSeleccionado(0);
        void cargarProductos();
    }, [open, cargarProductos]);

    useEffect(() => {
        if (!open || productoSeleccionado) return;

        inputBusquedaRef.current?.focus();
    }, [open, productoSeleccionado]);

    useEffect(() => {
        if (!productoSeleccionado) return;

        cantidadInputRef.current?.focus();
        cantidadInputRef.current?.select();
    }, [productoSeleccionado]);

    useEffect(() => {
        if (!productoSeleccionado) return;

        const manejarEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();

                setProductoSeleccionado(null);
                setCantidad("1");
            }
        };

        window.addEventListener("keydown", manejarEscape);

        return () => {
            window.removeEventListener("keydown", manejarEscape);
        };
    }, [productoSeleccionado]);

    const textoBusqueda = busqueda.trim().toLowerCase();

    const productosFiltrados = useMemo(() => {
        return productos.filter((producto) => {
            if (!textoBusqueda) return true;

            return (
                producto.nombre.toLowerCase().includes(textoBusqueda) ||
                producto.codigo_barras
                    ?.toLowerCase()
                    .includes(textoBusqueda)
            );
        });
    }, [productos, textoBusqueda]);

    useEffect(() => {
        setIndiceSeleccionado(0);
    }, [busqueda]);

    useEffect(() => {
        const elemento = listaRef.current?.querySelector(
            `[data-indice="${indiceSeleccionado}"]`
        );

        elemento?.scrollIntoView({
            block: "nearest",
            behavior: "smooth",
        });
    }, [indiceSeleccionado]);

    const productoYaAgregado = (productoId: number) => {
        return productosEnLista.some(
            (producto) => producto.producto_id === productoId
        );
    };

    const abrirModalCantidad = (producto: PropuestaCompra) => {
        if (productoYaAgregado(producto.producto_id)) return;

        setCantidad("1");
        setProductoSeleccionado(producto);
    };

    const cancelarCantidad = () => {
        setProductoSeleccionado(null);
        setCantidad("1");
    };

    const confirmarCantidad = (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();

        if (!productoSeleccionado) return;

        const cantidadNumerica = Number(cantidad);

        if (
            cantidad.trim() === "" ||
            !Number.isFinite(cantidadNumerica) ||
            cantidadNumerica <= 0
        ) {
            toast.error("Ingresa una cantidad mayor que 0");
            cantidadInputRef.current?.focus();
            cantidadInputRef.current?.select();
            return;
        }

        if (productoYaAgregado(productoSeleccionado.producto_id)) {
            toast.error("Este producto ya está en la lista");
            cancelarCantidad();
            return;
        }

        onAgregar(productoSeleccionado, cantidadNumerica);
        cancelarCantidad();
    };

    const manejarTecladoBusqueda = (
        event: React.KeyboardEvent<HTMLInputElement>
    ) => {
        if (event.key === "ArrowDown") {
            event.preventDefault();

            setIndiceSeleccionado((actual) =>
                Math.min(actual + 1, productosFiltrados.length - 1)
            );
        }

        if (event.key === "ArrowUp") {
            event.preventDefault();

            setIndiceSeleccionado((actual) =>
                Math.max(actual - 1, 0)
            );
        }

        if (event.key === "Enter") {
            event.preventDefault();

            const producto = productosFiltrados[indiceSeleccionado];

            if (producto) {
                abrirModalCantidad(producto);
            }
        }

        if (event.key === "Escape") {
            event.preventDefault();
            onClose();
        }
    };

    if (!open) return null;

    return (
        <div>
            <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                onMouseDown={(event) => {
                    if (event.target === event.currentTarget) {
                        onClose();
                    }
                }}
            >
                <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">

                    {/* Encabezado */}
                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                <Package size={20} />
                            </div>

                            <div>
                                <h2 className="text-lg font-bold text-slate-900">
                                    Agregar productos
                                </h2>

                                <p className="text-sm text-slate-500">
                                    Busca y selecciona los productos que necesitas
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Cerrar"
                            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* Buscador */}
                    <div className="border-b border-slate-100 p-4">
                        <div className="relative">
                            <Search
                                size={18}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />

                            <input
                                ref={inputBusquedaRef}
                                type="text"
                                value={busqueda}
                                onChange={(event) =>
                                    setBusqueda(event.target.value)
                                }
                                onKeyDown={manejarTecladoBusqueda}
                                placeholder="Buscar por nombre o código..."
                                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                                autoFocus
                            />
                        </div>

                        <div className="mt-2 flex items-center justify-between px-1">
                            <p className="text-xs text-slate-400">
                                {productosFiltrados.length} productos encontrados
                            </p>

                            <div className="hidden items-center gap-3 text-xs text-slate-400 sm:flex">
                                <span className="flex items-center gap-1">
                                    <ChevronUp size={14} />
                                    <ChevronDown size={14} />
                                    Navegar
                                </span>

                                <span>Enter para seleccionar</span>
                            </div>
                        </div>
                    </div>

                    {/* Resultados */}
                    <div
                        ref={listaRef}
                        className="min-h-0 flex-1 overflow-y-auto p-4"
                    >
                        {cargando ? (
                            <div className="py-12 text-center">
                                <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />

                                <p className="text-sm font-medium text-slate-600">
                                    Cargando productos...
                                </p>
                            </div>
                        ) : productosFiltrados.length === 0 ? (
                            <div className="py-12 text-center">
                                <Package
                                    size={34}
                                    className="mx-auto mb-3 text-slate-300"
                                />

                                <p className="font-medium text-slate-700">
                                    No se encontraron productos
                                </p>

                                <p className="mt-1 text-sm text-slate-400">
                                    Intenta con otro nombre o código.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {productosFiltrados.map(
                                    (producto, indice) => {
                                        const yaAgregado =
                                            productoYaAgregado(
                                                producto.producto_id
                                            );

                                        const seleccionado =
                                            indice === indiceSeleccionado;

                                        return (
                                            <div
                                                key={producto.producto_id}
                                                data-indice={indice}
                                                onMouseEnter={() =>
                                                    setIndiceSeleccionado(indice)
                                                }
                                                className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition ${
                                                    yaAgregado
                                                        ? "border-emerald-200 bg-emerald-50/70"
                                                        : seleccionado
                                                          ? "border-blue-400 bg-blue-50/70 shadow-sm"
                                                          : "border-slate-200 hover:border-slate-300"
                                                }`}
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate font-medium text-slate-900">
                                                        {producto.nombre}
                                                    </p>

                                                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                                                        {producto.codigo_barras && (
                                                            <span>
                                                                Código: {producto.codigo_barras}
                                                            </span>
                                                        )}

                                                        <span>
                                                            Stock:{" "}
                                                            {producto.stock_actual}{" "}
                                                            {producto.unidad_stock}
                                                            {producto.stock_actual !== 1 &&
                                                            producto.unidad_stock !== "kg"
                                                                ? "s"
                                                                : ""}
                                                        </span>
                                                    </div>
                                                </div>

                                                {yaAgregado ? (
                                                    <div className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-emerald-700">
                                                        <Check size={17} />
                                                        <span className="hidden sm:inline">
                                                            En la lista
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            abrirModalCantidad(producto)
                                                        }
                                                        className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                                                            seleccionado
                                                                ? "bg-blue-600 text-white hover:bg-blue-700"
                                                                : "border border-slate-200 text-slate-700 hover:bg-slate-50"
                                                        }`}
                                                    >
                                                        <Plus size={17} />
                                                        <span>Agregar</span>
                                                    </button>
                                                )}
                                            </div>
                                        );
                                    }
                                )}
                            </div>
                        )}
                    </div>

                    {/* Pie */}
                    <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                        <p className="text-xs text-slate-500">
                            Selecciona un producto para indicar la cantidad.
                        </p>

                        <button
                            type="button"
                            onClick={onClose}
                            className="cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-200/70"
                        >
                            Cerrar
                        </button>
                    </div>
                </div>
            </div>

            {/* Modal de cantidad */}
            {productoSeleccionado && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/20 p-4">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="titulo-cantidad"
                        className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl"
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                            <div>
                                <h3
                                    id="titulo-cantidad"
                                    className="text-lg font-bold text-slate-900"
                                >
                                    Cantidad a comprar
                                </h3>

                                <p className="mt-1 text-sm text-slate-500">
                                    Define cuánto necesitas pedir.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={cancelarCantidad}
                                aria-label="Cancelar"
                                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <form
                            onSubmit={confirmarCantidad}
                            className="p-5"
                        >
                            <div className="mb-5 rounded-xl border border-blue-100 bg-blue-50/70 p-3">
                                <p className="text-xs font-semibold text-blue-600">
                                    PRODUCTO
                                </p>

                                <p className="mt-1 font-semibold text-slate-900">
                                    {productoSeleccionado.nombre}
                                </p>

                                <p className="mt-1 text-sm text-slate-500">
                                    Unidad de compra:{" "}
                                    {productoSeleccionado.unidad_compra ??
                                        productoSeleccionado.unidad_stock}
                                </p>
                            </div>

                            <label
                                htmlFor="cantidad-producto"
                                className="mb-2 block text-sm font-semibold text-slate-700"
                            >
                                Cantidad
                            </label>

                            <div className="relative">
                                <input
                                    ref={cantidadInputRef}
                                    id="cantidad-producto"
                                    type="number"
                                    inputMode="decimal"
                                    min="0.000001"
                                    step="any"
                                    required
                                    value={cantidad}
                                    onChange={(event) =>
                                        setCantidad(event.target.value)
                                    }
                                    className="w-full rounded-xl border border-slate-200 px-4 py-3 pr-20 text-xl font-bold text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                                />

                                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                                    {productoSeleccionado.unidad_compra ??
                                        productoSeleccionado.unidad_stock}
                                </span>
                            </div>

                            <p className="mt-2 text-xs text-slate-400">
                                Enter para agregar · Esc para cancelar
                            </p>

                            <div className="mt-6 flex gap-3">
                                <button
                                    type="button"
                                    onClick={cancelarCantidad}
                                    className="flex-1 cursor-pointer rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="submit"
                                    className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                                >
                                    <Plus size={17} />
                                    Agregar
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
