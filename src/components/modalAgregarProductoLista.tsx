import { useEffect, useMemo, useState, useRef } from "react";
import { supabase } from "../lib/supabase";
import { ArrowLeft, Package, ShoppingCart, X, Loader2, Search } from "lucide-react";
import type { ProductoBusqueda } from "../types";
import { ControlCantidad } from "./ControlCantidad";

type Props = {
    open: boolean;
    listaId: number;
    onClose: () => void;
    onAdded: () => void;
};

export default function ModalAgregarProductoLista({ open, listaId, onClose, onAdded, }: Props) {
    const [productos, setProductos] = useState<ProductoBusqueda[]>([]);
    const [busqueda, setBusqueda] = useState("");
    const [productoSeleccionado, setProductoSeleccionado] = useState<ProductoBusqueda | null>(null);
    const [loading, setLoading] = useState(false);
    const cantidadRef = useRef<HTMLInputElement>(null);
    const busquedaRef = useRef<HTMLInputElement>(null);
    const [cantidadCompra, setCantidadCompra] = useState(0);
    const [cantidadExtra, setCantidadExtra] = useState(0);

    useEffect(() => {
        if (!open) return;
        const cargarProductos = async () => {
            const { data, error } = await supabase
                .from("stock_disponible")
                .select("id, nombre, codigo_barras, disponible, unidad_stock, unidad_compra, factor_compra")
                .eq("activo", true)
                .order("nombre");

            if (!error && data) {
                setProductos(data);
            }
        };
        cargarProductos();
    }, [open]);

    useEffect(() => {
        if (!productoSeleccionado) return;
        setTimeout(() => {
            cantidadRef.current?.focus();
            cantidadRef.current?.select();
        }, 0);
    }, [productoSeleccionado]);

    useEffect(() => {
        if (!open || productoSeleccionado) return;

        const timeout = setTimeout(() => {
            busquedaRef.current?.focus();
            busquedaRef.current?.select();
        }, 0);

        return () => clearTimeout(timeout);
    }, [open, productoSeleccionado]);

    const productosFiltrados = useMemo(() => {
        return productos.filter(
            (p) =>
                p.nombre
                    .toLowerCase()
                    .includes(busqueda.toLowerCase()) ||
                p.codigo_barras?.includes(busqueda)
        );
    }, [productos, busqueda]);



    const agregarProducto = async () => {
        if (!productoSeleccionado || loading || cantidad <= 0) return;

        setLoading(true);

        try {
            const {
                data: { user },
                error: errorUsuario,
            } = await supabase.auth.getUser();

            if (errorUsuario || !user) {
                console.error("No se pudo obtener el usuario:", errorUsuario);
                return;
            }

            const { error } = await supabase.rpc(
                "agregar_producto_lista",
                {
                    p_lista_id: listaId,
                    p_producto_id: productoSeleccionado.id,
                    p_cantidad: cantidad,
                    p_created_by: user.id,
                }
            );

            if (error) {
                console.error("Error al agregar producto:", error);
                return;
            }

            setBusqueda("");
            setProductoSeleccionado(null);
            setCantidadCompra(0);
            setCantidadExtra(0);

            await onAdded();

        } catch (error) {
            console.error("Error inesperado al agregar producto:", error);
        } finally {
            setLoading(false);
        }
    };

    const cerrar = () => {
        if (loading) return;

        setBusqueda("");
        setProductoSeleccionado(null);
        setCantidadCompra(0);
        setCantidadExtra(0);

        onClose();
    };

    const tienePresentacionCompra =
        productoSeleccionado &&
        productoSeleccionado.unidad_compra &&
        productoSeleccionado.factor_compra &&
        productoSeleccionado.factor_compra > 1;
    const factor = productoSeleccionado?.factor_compra ?? 1;

    const cantidad = tienePresentacionCompra
        ? cantidadCompra * factor + cantidadExtra
        : cantidadExtra;

    const disponible = productoSeleccionado?.disponible ?? 0

    const disponibleCompra = Math.floor(disponible / factor);

    const actualizarCantidadExtra: React.Dispatch<React.SetStateAction<number>> = (nuevoValor) => {
        const valor = typeof nuevoValor === "function"
            ? nuevoValor(cantidadExtra)
            : nuevoValor;

        const cantidadTotalExtra = Math.max(0, valor);

        const bultosAdicionales = Math.floor(
            cantidadTotalExtra / factor
        );

        const piezasRestantes = cantidadTotalExtra % factor;

        setCantidadCompra((actual) => actual + bultosAdicionales);
        setCantidadExtra(piezasRestantes);
    };

    useEffect(() => {
        if (!productoSeleccionado) return;
        setCantidadCompra(0);
        setCantidadExtra(1);
    }, [productoSeleccionado])

    useEffect(() => {
        if (open) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }

        return () => {
            document.body.style.overflow = "";
        };
    }, [open]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-4"
            onClick={() => {
                if (!loading) cerrar();
            }}
        >
            <div
                className="bg-white rounded-3xl w-full max-w-xl h-[90dvh] max-h-[650px] min-h-[420px] flex flex-col overflow-hidden shadow-xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="border-b p-4 sm:p-5">
                    {productoSeleccionado && (
                        <button
                            onClick={() => {
                                setProductoSeleccionado(null);
                                setCantidadCompra(0);
                                setCantidadExtra(0);

                            }}
                            className="text-blue-600 flex items-center gap-2 hover:text-blue-700 cursor-pointer mb-3"
                        >

                            <ArrowLeft size={18} />
                            Cambiar Producto
                        </button>
                    )}
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-bold">
                            {productoSeleccionado
                                ? "Cantidad del producto"
                                : "Agregar producto"
                            }
                        </h2>

                        <button
                            onClick={cerrar}
                            className="text-gray-500 hover:text-gray-700 cursor-pointer"
                        >
                            <X size={28} />
                        </button>
                    </div>

                </div>
                <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-5 space-y-4 overflow-hidden">
                    {!productoSeleccionado && (
                        <div className="relative">
                            <Search
                                size={19}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                            />

                            <input
                                ref={busquedaRef}
                                type="text"
                                placeholder="Buscar por nombre o código..."
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                            />
                        </div>
                    )}
                    {!productoSeleccionado ? (
                        <div className="min-h-0 flex-1 overflow-y-auto space-y-2 pr-1">
                            {productosFiltrados.length === 0 && (
                                <div className="rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center">
                                    <Search size={24} className="mx-auto text-slate-300" />

                                    <p className="mt-3 text-sm font-semibold text-slate-600">
                                        No se encontraron productos
                                    </p>

                                    <p className="mt-1 text-xs text-slate-400">
                                        Intenta con otro nombre o código.
                                    </p>
                                </div>
                            )}
                            {productosFiltrados.map((producto) => (
                                <button
                                    key={producto.id}
                                    onClick={() => setProductoSeleccionado(producto)}
                                    className="group w-full cursor-pointer rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-blue-300 hover:bg-indigo-50/40"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition group-hover:bg-blue-100 group-hover:text-blue-600">
                                            <Package size={20} />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-semibold text-slate-800">
                                                {producto.nombre}
                                            </p>

                                            <p className="mt-1 text-xs text-slate-400">
                                                Código: {producto.codigo_barras || "Sin código"}
                                            </p>
                                        </div>

                                        <div className="shrink-0 text-right">
                                            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                                                Disponible
                                            </p>
                                            <p className="mt-1 text-sm font-bold text-emerald-600">
                                                {producto.disponible}
                                            </p>
                                        </div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    ) : (

                        <div className="space-y-4">
                            {tienePresentacionCompra ? (


                                <div>
                                    <div className="bg-blue-50 rounded-2xl p-5">
                                        <h3 className="text-xl font-bold">
                                            {productoSeleccionado.nombre}
                                        </h3>
                                        <p className="text-sm text-gray-500">
                                            {productoSeleccionado.codigo_barras}
                                        </p>
                                        {tienePresentacionCompra && (
                                            <p>
                                                1 {productoSeleccionado.unidad_compra} = {" "} {factor} {" "} {productoSeleccionado.unidad_stock}{disponibleCompra !== 1 && "s"}
                                            </p>
                                        )}

                                        <div className="grid grid-cols-2 gap-4 mt-4">
                                            <div className="bg-white rounded-xl p-3 border">
                                                <div className="flex gap-1">
                                                    <Package size={18} />
                                                    <p className="text-xs text-gray-500">
                                                        Disponible
                                                    </p>
                                                </div>
                                                <p className="font-semibold text-green-700">
                                                    {disponibleCompra} {productoSeleccionado.unidad_compra}
                                                    {disponibleCompra !== 1 && "s"}

                                                    {disponible % factor > 0 &&
                                                        ` + ${disponible % factor} ${productoSeleccionado.unidad_stock}`
                                                    }
                                                </p>

                                            </div>
                                            <div className="bg-white rounded-xl p-3 border">
                                                <div className="flex gap-1">
                                                    <ShoppingCart size={18} />
                                                    <p className="text-xs text-gray-500">
                                                        Vas a agregar
                                                    </p>
                                                </div>
                                                <p className="font-semibold text-blue-700">
                                                    {cantidadCompra > 0 ? (
                                                        <>
                                                            {cantidadCompra} {productoSeleccionado.unidad_compra}
                                                            {cantidadCompra !== 1 && "s"}
                                                            {cantidadExtra > 0 &&
                                                                ` + ${cantidadExtra} ${productoSeleccionado.unidad_stock}`
                                                            }
                                                        </>
                                                    ) : (
                                                        <>
                                                            {cantidadExtra} {productoSeleccionado.unidad_stock}
                                                            {cantidadExtra !== 1 && "s"}
                                                        </>
                                                    )}
                                                </p>
                                                <p className="text-xs text-gray-500 mt-1">
                                                    ({cantidad} {productoSeleccionado.unidad_stock}{cantidadExtra !== 1 && "s"})
                                                </p>

                                            </div>
                                        </div>
                                                        
                                    </div>

                                    <div>


                                        <div>
                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <ControlCantidad
                                                        titulo={`${productoSeleccionado.unidad_compra}s completas`}
                                                        valor={cantidadCompra}
                                                        setValor={setCantidadCompra}
                                                        min={0}
                                                    />
                                                </div>
                                                <div>
                                                    <ControlCantidad
                                                        titulo={`${productoSeleccionado.unidad_stock}s adicionales`}
                                                        valor={cantidadExtra}
                                                        setValor={actualizarCantidadExtra}
                                                        min={0}
                                                    />
                                                </div>
                                            </div>

                                        </div>

                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <div className="bg-blue-50 rounded-2xl p-5">

                                        <h3 className="text-xl font-bold">
                                            {productoSeleccionado.nombre}
                                        </h3>
                                        <p className="text-sm text-gray-500">
                                            {productoSeleccionado.codigo_barras}
                                        </p>
                                        <div className="border-t my-4" />
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm text-gray-500">
                                                    Disponible
                                                </p>
                                                <p className="text-2xl font-bold text-green-700">
                                                    {disponible}
                                                </p>
                                                <p className="text-sm text-gray-500">
                                                    {productoSeleccionado.unidad_stock}
                                                </p>
                                            </div>
                                            <Package size={38} className="text-blue-400" />
                                        </div>

                                    </div>

                                    <div>
                                        <ControlCantidad
                                            titulo="Cantidad"
                                            valor={cantidadExtra}
                                            setValor={setCantidadExtra}
                                            min={1}

                                        />
                                    </div>
                                </div>
                            )}
                            <div className="flex flex-col gap-3">
                                {productoSeleccionado?.disponible < cantidad && (
                                    <p className="bg-red-50 border border-red-200 rounded-xl p-3">
                                        ⚠ No hay suficiente stock disponible actualente pregunte por su disponibilidad en bodega.
                                    </p>
                                )}

                                <button
                                    disabled={loading}
                                    onClick={agregarProducto}
                                    className={`flex-1 rounded-2xl py-3 font-semibold transition flex items-center justify-center gap-2 ${loading
                                            ? "bg-gray-400 cursor-not-allowed"
                                            : "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                                        }`}
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            Agregando...
                                        </>
                                    ) : (
                                        <>
                                            {tienePresentacionCompra
                                                ? cantidadCompra > 0
                                                    ? `Agregar ${cantidadCompra} ${productoSeleccionado.unidad_compra}${cantidadCompra !== 1 ? "s" : ""
                                                    }${cantidadExtra > 0
                                                        ? ` + ${cantidadExtra} ${productoSeleccionado.unidad_stock}${cantidadExtra !== 1 ? "s" : ""}`
                                                        : ""
                                                    }`
                                                    : `Agregar ${cantidadExtra} ${productoSeleccionado.unidad_stock}${cantidadExtra !== 1 ? "s" : ""
                                                    }`
                                                : `Agregar ${cantidadExtra} ${productoSeleccionado.unidad_stock}${cantidadExtra !== 1 ? "s" : ""
                                                }`}
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}