import { useCallback, useEffect, useState } from "react";
import type { PropuestaCompra } from "../types";
import { supabase } from "../lib/supabase";
import toast from "react-hot-toast";
import { Check, Package, Plus, Search, X } from "lucide-react";
import type { ProductoDisponible } from "../types/productoDisponible";

type ProductoLista = {
    producto_id: number;
}


type Props = {
    open: boolean;
    onClose: () => void;
    productosEnLista: ProductoLista[];
    proveedorId: number | null;
    tipoLista: "general" | "proveedor";
    onAgregar: (producto: PropuestaCompra, cantidad: number) => void;
};

export default function ModalAgregarProductoListaCompra({open, onClose, productosEnLista, onAgregar, proveedorId, tipoLista}: Props) {
    const [productos, setProductos] = useState<PropuestaCompra[]>([]);
    const [busqueda, setBusqueda] = useState("");
    const [cargando, setCargando] = useState(false);

    const cargarProductos = useCallback(async () => {
        setCargando(true);
        const {data, error} = await supabase.rpc(
            "obtener_productos_para_lista_compra",
            {
            p_proveedor_id:
                tipoLista === "proveedor"
                    ? proveedorId
                    : null,
            }
        );
        if (error) {
            console.error("Error al cargar productos:", error);
            toast.error("Error al cargar productos");
            setProductos([]);
            setCargando(false);
            return;
        }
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
                factor_compra: Number(producto.factor_compra ?? 1),
                unidad_compra: producto.unidad_compra ?? producto.unidad_stock,
                proveedor_id: producto.proveedor_id ?? null,
                proveedor_nombre: producto.proveedor_nombre ?? null,
                precio_ultimo: producto.precio_ultimo !== null
                                    ? Number(producto.precio_ultimo)
                                    : null
                ,
                cantidad_sugerida: 0,
            }));
            setProductos(productosFormateados);
            setCargando(false);
    }, [tipoLista, proveedorId]);

    useEffect(() => {
        if (!open) return;
        void cargarProductos();
    }, [open, cargarProductos]);

    const textoBusqueda = busqueda.trim().toLowerCase();

    const productosFiltrados = productos.filter((producto) => {
        if (!textoBusqueda) return true;
        return (
            producto.nombre.toLowerCase().includes(textoBusqueda) || producto.codigo_barras?.toLowerCase().includes(textoBusqueda)
        );
    });

    const productoYaAgregado = (productoId: number) => {
        return productosEnLista.some((producto) => producto.producto_id === productoId);
    };

    const obtenerCantidadInicial = (producto: PropuestaCompra) => {
        const sugerida = Math.max(
            producto.stock_objetivo - 
                producto.stock_actual,
            0
        );
        return sugerida > 0 ? sugerida : 1;
    };

    const agregarProducto = (
        producto: PropuestaCompra
    ) => {
        if (productoYaAgregado(producto.producto_id)) {
            return;
        }
        const cantidad = obtenerCantidadInicial(producto);
        onAgregar(producto, cantidad);
    };

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100">
                            <Package size={20} className="text-gray-600"/>
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-900">
                                Agregar productos
                            </h2>
                            <p className="text-sm text-gray-500">
                                Busca productos para agregarlos a la lista
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
                    >
                        <X size={20}/>
                        
                    </button>
                </div>
                <div className="border-b border-gray-100 p-4">
                    <div className="relative">
                        <Search
                            size={18}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input 
                            type="text" 
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            placeholder="Buscar por nombre o código..."
                            className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                            autoFocus
                        
                        />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto p-4">
                    {cargando ? (
                        <div className="py-10 text-center">
                            <p className="mx-auto mb-3 text-gray-400">
                                Cargando productos...
                            </p>
                        </div>
                    ) : productosFiltrados.length === 0 ? (
                        <div className="py-10 text-center">
                            <Package size={32} className="mx-auto mb-3 text-gray-400"/>
                            <p className="font-medium text-gray-700">
                                No se encontraron productos
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {productosFiltrados.map(
                                (producto) => {
                                    const yaAgregado =
                                        productoYaAgregado(
                                            producto.producto_id
                                        );
                                    return (
                                        <div
                                            key={producto.producto_id}
                                            className={`flex items-center justify-between rounded-xl border p-4 transition ${
                                                yaAgregado
                                                    ? "border-green-200 bg-green-50"
                                                    : "border-gray-200 hover:border-gray-300"
                                            }`}
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate font-medium text-gray-900">
                                                    {producto.nombre}
                                                </p>
                                                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-500">
                                                    {producto.codigo_barras && (
                                                        <span>
                                                            {producto.codigo_barras}
                                                        </span>
                                                    )}
                                                    <span>
                                                        Stock:{" "}
                                                        {producto.stock_actual}
                                                        {" "}{producto.unidad_stock}{producto.stock_actual !== 1 && producto.unidad_stock !== "kg" ? "s" : "" }
                                                    </span>
                                                </div>
                                            </div>
                                            {yaAgregado ? (
                                                <div className="ml-4 flex shrink-0 items-center gap-2 text-sm font-medium text-green-700">
                                                    <Check size={18}/>
                                                    <span>
                                                        En la lista
                                                    </span>
                                                </div>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        agregarProducto(producto)
                                                    }}
                                                    className="ml-4 flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                                                >
                                                    <Plus size={17}/>
                                                    Agregar
                                                </button>
                                            )}
                                        </div>
                                    );
                                }
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}