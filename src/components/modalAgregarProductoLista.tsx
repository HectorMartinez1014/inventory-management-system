import { useEffect, useMemo, useState, useRef } from "react";
import { supabase } from "../lib/supabase";
import { ArrowLeft, Package, ShoppingCart, X, Loader2 } from "lucide-react";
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
        if (!open) return;
        setTimeout(() => {
            busquedaRef.current?.focus();
        }, 0);
    }, [open])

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
        if (!productoSeleccionado) return;
        const { data: { user }, } = await supabase.auth.getUser();
        setLoading(true);
        const { error } = await supabase.rpc(
            "agregar_producto_lista",
            {
                p_lista_id: listaId,
                p_producto_id: productoSeleccionado.id,
                p_cantidad: cantidad,
                p_created_by: user?.id,
            }
        );
        setLoading(false);
        if (error) {
            console.error(error);
            return;
        }
        setBusqueda("");
        setProductoSeleccionado(null);
        await onAdded();
    };

    const cerrar = () => {
        setBusqueda("");
        setProductoSeleccionado(null);
        onAdded();
        onClose();
        setCantidadCompra(0);
        setCantidadExtra(0);
    }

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
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-3 sm:p-4" onClick={cerrar}>
            <div className="bg-white rounded-3xl w-full max-w-xl max-h-[90vh] overflow-hidden shadow-xl" onClick={(e) => e.stopPropagation()}>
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
                <div className=" p-4 sm:p-5 space-y-4 overflow-y-auto max-h-[75vh]">
                    {!productoSeleccionado && (
                        <input
                            ref={busquedaRef}
                            type="text"
                            placeholder="Buscar producto..."
                            value={busqueda}
                            onChange={(e) =>
                                setBusqueda(e.target.value)
                            }
                            className="w-full border rounded-2xl p-3 text-base"
                        />
                    )}
                    {!productoSeleccionado ? (
                        <div className="max-h-[55vh] overflow-y-auto space-y-2">
                            {productosFiltrados.map((producto) => (
                                <button
                                    key={producto.id}
                                    onClick={() =>
                                        setProductoSeleccionado(producto)
                                    }
                                    className="w-full text-left p-3 rounded-2xl border border-gray-200 hover:bg-gray-50 cursor-pointer"
                                >
                                    <div>
                                        <p className="font-semibold">
                                            {producto.nombre}
                                        </p>
                                    </div>
                                    <p className="text-sm text-gray-500">
                                        {producto.codigo_barras}
                                    </p>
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
                                                        max={disponibleCompra}
                                                    />
                                                </div>
                                                <div>
                                                    <ControlCantidad
                                                        titulo={`${productoSeleccionado.unidad_stock}s adicionales`}
                                                        valor={cantidadExtra}
                                                        setValor={setCantidadExtra}
                                                        min={0}
                                                        max={Math.min(factor - 1, disponible)}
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
                                        ⚠ No hay suficiente stock disponible
                                    </p>
                                )}

                                <button
                                    disabled={loading || cantidad <= 0}
                                    onClick={agregarProducto}
                                    className={`flex-1 rounded-2xl py-3 font-semibold transition flex items-center justify-center gap-2 ${loading || productoSeleccionado.disponible < cantidad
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