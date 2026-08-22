import { useEffect, useState } from "react";
import { Search, Package, AlertTriangle, XCircle, Eye, History } from "lucide-react";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";
import type { StockBodega } from "../types";
import ModalDetalleInventario from "../components/modalDetalleInventario";
import ModalAjusteInventario from "../components/modalAjusteInventario";
import ModalHistorialMovimientos from "../components/modalHistorialMovimientos";

export default function Inventario() {
    const [productos, setProductos] = useState<StockBodega[]>([]);
    const [cargando, setCargando] = useState(false);
    const [busqueda, setBusqueda] = useState("");
    const [filtroEstado, setFiltroEstado] = useState<"todos" | "normal" | "bajo" | "agotado">("todos");
    const [productoSeleccionado, setProductoSeleccionado] = useState<number | null>(null);
    const [modalDetalle, setModalDetalle] = useState(false);
    const [productoAjuste, setProductoAjuste] = useState<StockBodega | null>(null);
    const [historialOpen, setHistorialOpen] = useState(false);

    const abrirDetalle = (productoId: number) => {
        setProductoSeleccionado(productoId);
        setModalDetalle(true);
    }

    const cargarInventario = async () => {
        setCargando(true);
        const { data, error } = await supabase
            .from("stock_bodega")
            .select("*")
            .order("nombre", { ascending: true });

        if (error) {
            console.error("Error al caragar inventario", error);
            toast.error("Error al cargar inventario");
            setProductos([]);
            setCargando(false);
            return;
        }
        setProductos((data ?? []) as StockBodega[]);
        setCargando(false);
    }

    useEffect(() => {
        void cargarInventario();
    }, []);

    const productosFiltrados = productos.filter((producto) => {
        const texto = busqueda.trim().toLowerCase();

        const coincideBusqueda =
            texto === "" ||
            producto.nombre.toLowerCase().includes(texto) ||
            producto.codigo_barras?.toLowerCase().includes(texto);

        const agotado = producto.stock_actual <= 0;
        
        const bajo =
            !agotado &&
            producto.stock_actual <= producto.stock_minimo;

        const coincideEstado =
            filtroEstado === "todos" ||
            (filtroEstado === "agotado" && agotado) ||
            (filtroEstado === "bajo" && bajo) ||
            (filtroEstado === "normal" && !agotado && !bajo);

        return coincideBusqueda && coincideEstado;
    });

    const productosActivos = productos.filter(
        (producto) => producto.activo
    );

    const productosBajoStock = productosActivos.filter(
        (producto) => 
            producto.stock_actual > 0 &&
            producto.stock_actual <= producto.stock_minimo
    );

    const productosAgotados = productos.filter(
        (producto) => producto.stock_actual <= 0
    );

    const formatearCantidad = (cantidad: number) => {
        return Number(cantidad).toLocaleString("es-MX", {
            maximumFractionDigits: 2,
        });
    };


    return (
        <div className="min-h-[calc(100vh-48px)] p-4 ">
            <div className="flex flex-col gap-4">
                <div className="rounded-2xl bg-white p-5 shadow-md">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h1 className="text-xl font-bold text-gray-900">
                                Inventario
                            </h1>
                            <p className="mt-1 text-sm text-gray-500">
                                Control de existencias de la bodega
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setHistorialOpen(true)}
                            className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                        >
                            <History size={18}/>
                            Historial
                        </button>
                    </div>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="rounded-2xl bg-white p-5 shadow-md">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100">
                                <Package size={21} className="text-gray-600"/>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">
                                    Productos
                                </p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {productosActivos.length}
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className="rounded-2xl bg-white p-5 shadow-md">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100">
                                <AlertTriangle size={21} className="text-gray-600"/>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">
                                    Stock bajo
                                </p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {productosBajoStock.length}
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className="rounded-2xl bg-white p-5 shadow-md">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100">
                                <XCircle size={21} className="text-gray-600"/>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">
                                    Agotados
                                </p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {productosAgotados.length}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="rounded-2xl bg-white p-4 shadow-md">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
                        <div className="flex-1">
                            <label className="mb-1 block text-xs font-medium text-gray-500">Buscar producto</label>
                            <div className="relative">
                                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                                <input 
                                    type="text"
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)} 
                                    placeholder="Nombre o código de barras..."
                                    className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                />
                            </div>
                        </div>
                        <div className="w-full lg:w-52">
                            <label className="mb-1 block text-xs font-medium text-gray-500">Estado</label>
                            <select
                                value={filtroEstado}
                                onChange={(e) => 
                                    setFiltroEstado(
                                        e.target.value as
                                            | "todos"
                                            | "normal"
                                            | "bajo"
                                            | "agotado"       
                                    )
                                }
                                className="w-full cursor-pointer rounded-xl border border-gray-200 bg-white p-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                            >
                                <option value="todos">Todos</option>
                                <option value="normal">Stock normal</option>
                                <option value="bajo">Stock bajo</option>
                                <option value="agotado">Agotados</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div className="rounded-2xl bg-white shadow-md">
                    <div className="border-b border-gray-100 px-5 py-4">
                        <h2 className="font-semibold text-gray-900">
                            Existencia
                        </h2>
                        {!cargando && (
                            <p className="mt-0.5 text-xs text-gray-500">
                                {productosFiltrados.length}{" "}
                                {productosFiltrados.length === 1
                                    ? "producto"
                                    : "productos"
                                }
                            </p>
                        )}
                    </div>
                    {cargando ? (
                        <div className="flex items-center justify-center p-10">
                            <p className="text-sm text-gray-500">
                                Cargando inventario...
                            </p>
                        </div>
                    ) : productosFiltrados.length === 0 ? (
                        <div className="flex flex-col items-center justify-center p-10 text-center">
                            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100">
                                <Search size={22} className="text-gray-400"/>
                                
                            </div>
                            <p className="font-medium text-gray-500">
                                No se encontraron productos
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="border-b border-gray-200 bg-gray-50">
                                    <tr>
                                        <th className="px-5 py-3 text-left font-medium text-gray-500">
                                            Producto
                                        </th>
                                        <th className="px-5 py-3 text-left font-medium text-gray-500">
                                            Código
                                        </th>
                                        <th className="px-5 py-3 text-left font-medium text-gray-500">
                                            Stock
                                        </th>
                                        <th className="px-5 py-3 text-left font-medium text-gray-500">
                                            Minimo
                                        </th>
                                        <th className="px-5 py-3 text-left font-medium text-gray-500">
                                            Objetivo
                                        </th>
                                        <th className="px-5 py-3 text-center font-medium text-gray-500">
                                            Estado
                                        </th>
                                        <th className="px-5 py-3 text-center font-medium text-gray-500">
                                            Detalle
                                        </th>
                                        <th className="px-5 py-3 text-center font-medium text-gray-500">
                                            Acciones
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {productosFiltrados.map((producto) => {
                                        const agotado =
                                            producto.stock_actual <= 0;
                                        const bajo =
                                            !agotado && 
                                            producto.stock_actual <= 
                                                producto.stock_minimo;
                                        return (
                                            <tr
                                                key={producto.id}
                                                className="transition hover:bg-gray-50"
                                            >
                                                <td className="px-5 py-4 font-medium text-gray-900">
                                                    {producto.nombre}
                                                </td>
                                                <td className="px-5 py-4 text-gray-500">
                                                    {producto.codigo_barras || "—"}
                                                </td>
                                                <td className="px-5 py-4 text-left font-semibold text-gray-900">
                                                    {formatearCantidad(
                                                        producto.stock_actual
                                                    )}{" "}
                                                    <span>
                                                        {producto.unidad_stock}{producto.stock_actual !== 1 ? "s" : ""}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-4 text-center text-gray-600">
                                                    {formatearCantidad(
                                                        producto.stock_minimo
                                                    )}
                                                </td>
                                                <td className="px-5 py-4 text-center text-gray-600">
                                                    {formatearCantidad(
                                                        producto.stock_objetivo
                                                    )}
                                                </td>
                                                <td className="px-4 py-4 text-center">
                                                    {agotado ? (
                                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                                                            <XCircle size={14}/>
                                                            Agotado
                                                        </span>
                                                    ) : bajo ? (
                                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                                                            <AlertTriangle size={14}/>
                                                            Stock bajo
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                                                            Normal
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-5 py-4 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => abrirDetalle(producto.id)}
                                                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
                                                    >
                                                        <Eye size={17}/>
                                                    </button>
                                                </td>
                                                <td className="px-5 py-4 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => setProductoAjuste(producto)}
                                                        className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer"
                                                    >
                                                        Ajustar
                                                    </button>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
            <ModalDetalleInventario
                open={modalDetalle}
                productoId={productoSeleccionado}
                onClose={() => {
                    setModalDetalle(false);
                    setProductoSeleccionado(null);
                }}
            />
            <ModalAjusteInventario
                open={productoAjuste !== null}
                producto={productoAjuste}
                onClose={() => setProductoAjuste(null)}
                onSave={() => {
                    void cargarInventario();
                }}
            />
            <ModalHistorialMovimientos
                open={historialOpen}
                onClose={() => setHistorialOpen(false)}
            />
        </div>
    );
}