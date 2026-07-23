import { useEffect, useMemo, useState, useRef } from "react";
import { supabase } from "../lib/supabase";
import { X } from "lucide-react";
import type { ProductoBusqueda } from "../types";

type Props = {
    open: boolean;
    listaId: number;
    onClose: () => void;
    onAdded: () => void;
};

export default function ModalAgregarProductoLista({open, listaId, onClose, onAdded,}: Props) {
    const [productos, setProductos] = useState<ProductoBusqueda[]>([]);
    const [busqueda, setBusqueda] = useState("");
    const [productoSeleccionado, setProductoSeleccionado] = useState<ProductoBusqueda | null>(null);
    const [cantidad, setCantidad] = useState(1);
    const [loading, setLoading] = useState(false);
    const cantidadRef = useRef<HTMLInputElement>(null);
    const busquedaRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!open) return;
        const cargarProductos = async () => {
            const { data, error } = await supabase
                .from("stock_disponible")
                .select("id, nombre, codigo_barras, disponible")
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
        setCantidad(1);
        setProductoSeleccionado(null);
        await onAdded();
    };

    const cerrar = () => {
        setBusqueda("");
        setCantidad(1);
        setProductoSeleccionado(null);
        onAdded();
        onClose();
    }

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
                <div className="border-b p-4 sm:p-5 flex justify-between items-center">
                    <h2 className="text-xl font-bold">
                        Agregar Producto
                    </h2>
                    <button
                        onClick={cerrar}
                        className="text-gray-500 hover:text-gray-700 cursor-pointer"
                    >
                        <X size={28}/>
                    </button>
                </div>
                <div className=" p-4 sm:p-5 space-y-4 overflow-y-auto max-h-[75vh]">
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
                                    <p className="font-semibold">
                                        {producto.nombre}
                                    </p>
                                    <p className="text-sm text-gray-500">
                                        {producto.codigo_barras}
                                    </p>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="bg-blue-50 rounded-2xl p-4">
                                <p className="font-bold text-lg">
                                    {productoSeleccionado.nombre}
                                </p>
                                <p className="text-gray-500 text-sm">
                                    {productoSeleccionado.codigo_barras}
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm text-gray-500 mb-2">
                                    Cantidad
                                </label>
                                <input 
                                    ref={cantidadRef}
                                    type="number" 
                                    inputMode="decimal"
                                    min={0.01}
                                    value={cantidad}
                                    onChange={(e) =>
                                        setCantidad(
                                            Number(e.target.value)
                                        )
                                    }
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            void agregarProducto();
                                        }
                                    }}
                                    className="w-full border rounded-2xl p-3 text-base"    
                                />
                                {productoSeleccionado?.disponible < cantidad && (
                                    <p className="text-sm text-yellow-800 mt-2 bg-yellow-50">
                                        ⚠ No hay suficiente stock disponible
                                    </p>
                                )}
                            </div>
                            <div className="flex flex-col sm:flex-row gap-3">
                                <button
                                    onClick={() => 
                                        setProductoSeleccionado(null)
                                    }
                                    className="flex-1 bg-gray-100 hover:bg-gray-200 rounded-2xl py-3 font-medium cursor-pointer"
                                >
                                    Cambiar Producto
                                </button>
                                <button
                                    disabled={loading || cantidad <= 0}
                                    onClick={agregarProducto}
                                    className={`flex-1 rounded-2xl py-3 font-semibold cursor-pointer ${
                                        productoSeleccionado.disponible < cantidad
                                            ? "bg-gray-400"
                                            : "bg-blue-600 hover:bg-blue-700 text-white"
                                    }`}
                                >
                                    Agregar
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}