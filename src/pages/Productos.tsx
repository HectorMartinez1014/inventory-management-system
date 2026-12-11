import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase"
import ModalNuevoProducto from "../components/modalNuevoProducto";
import { useNavigate } from "react-router-dom";
import ModalDetalleProducto from "../components/modalDetalleProducto"
import type { Producto, ProductoBase } from "../types";
import { Plus, Search, Package, Layers3, ChevronRight, Boxes, } from "lucide-react";
import ModalNuevoProductoBase from "../components/modalNuevoProductoBase";
import ModalDetalleProductoBase from "../components/modalDetalleProductoBase";

export default function Productos() {
    const [productos, setProductos] = useState<Producto[]>([]);
    const [busqueda, setBusqueda] = useState("");
    const [mostrarModal, setMostrarModal] = useState(false);
    const [productoSeleccionado, setProductoSeleccionado] = useState<Producto | null>(null);
    const [mostrarModalProductoBase, setMostrarModalProductoBase] = useState(false);
    const [productosBase, setProductosBase] = useState<ProductoBase[]>([]);
    const navigate = useNavigate();
    const [vista, setVista] = useState<"productos" | "base">("productos");
    const [productoBaseSeleccionado, setProductoBaseSeleccionado] = useState<ProductoBase | null>(null);

    useEffect(() => {
        const checkUser = async () => {
            const { data } = await supabase.auth.getUser();

            if (!data.user) {
                navigate("/login");
            }
        };
        checkUser();
    }, [navigate])

    const fetchProductos = useCallback(async () => {
        const { data, error } = await supabase
            .from("tabla_productos")
            .select("*");

        if (!error && data) {
            setProductos(data);

            setProductoSeleccionado(actual => {
                if (!actual) return null;

                const actualizado = data.find(
                    p => p.id === actual.id
                );

                return actualizado ?? actual;
            });
        }
    }, []);

    const fetchProductosBase = useCallback(async () => {
        const { data, error } = await supabase
            .from("tabla_productos_base")
            .select("*")
            .order("nombre");

        if (!error && data) {
            setProductosBase(data);
        }
    }, []);


    useEffect(() => {
        fetchProductos();
        fetchProductosBase();
    }, [fetchProductos, fetchProductosBase]);

    const productosFiltrados = productos.filter((p) => 
        p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        p.codigo_barras.toString().includes(busqueda)
    );

    const productosBaseFiltrados = productosBase.filter((p) =>
        p.nombre.toLowerCase().includes(busqueda.toLowerCase())
    );

    const obtenerEstadoExistencia = (
        stockActual: number,
        stockMinimo: number
    ) => {
        if (stockActual <= 0) {
            return {
                texto: "Sin stock",
                color: "text-red-700",
                fondo: "bg-red-50",
                borde: "border-red-100",
                punto: "bg-red-500",
            };
        }

        if (stockActual <= stockMinimo) {
            return {
                texto: "Stock bajo",
                color: "text-amber-700",
                fondo: "bg-amber-50",
                borde: "border-amber-100",
                punto: "bg-amber-500",
            };
        }

        return {
            texto: "Disponible",
            color: "text-emerald-700",
            fondo: "bg-emerald-50",
            borde: "border-emerald-100",
            punto: "bg-emerald-500",
        };
    };

    const pluralizarUnidad = (unidad: string) => {
        switch (unidad) {
            case "pieza":
                return "piezas";
            case "rollo":
                return "rollos";
            case "caja":
                return "cajas";
            case "bulto":
                return "bultos";
            case "kg":
                return "kg";
            default:
                return unidad;
        }
    };

    return (
        <div className="min-h-full bg-gray-50/60 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-400">
                <div className="mb-6">
                    <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
                        <div>
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                                    <Package size={22}/>
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                                        Productos
                                    </h1>
                                    <p className="mt-0.5 text-sm text-gray-500">
                                        Administración de productos.
                                    </p>
                                </div>
                            </div>
                        </div>
                        <div className="flex w-full flex-col gap-3 sm:flex-row xl:w-auto">
                            <div className="relative w-full sm:w-72">
                                <Search size={19} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"/>
                                <input 
                                    type="text" 
                                    placeholder={
                                        vista === "productos"
                                            ? "Buscar producto..."
                                            : "Buscar producto base..."
                                    }
                                    className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 text-sm text-gray-700 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                
                                />
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => setMostrarModal(true)}
                                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98] cursor-pointer sm:flex-none"
                                >
                                    <Plus size={18}/>
                                    <span>Producto</span>
                                </button>
                                <button
                                    onClick={() => setMostrarModalProductoBase(true)}
                                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] cursor-pointer sm:flex-none"
                                >
                                    <Plus size={18}/>
                                    <span>Producto base</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="inline-flex w-full rounded-xl border border-gray-200 bg-white p-1 shadow-sm sm:w-auto">
                        <button
                            onClick={() => {
                                setVista("productos");
                                setBusqueda("");
                            }}
                            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition cursor-pointer sm:flex-none ${
                                vista === "productos"
                                    ? "bg-blue-600 text-white shadow-sm"
                                    : "text-gray-600 hover:bg-gray-50"
                            }`}
                        >
                            <Package size={17}/>
                            Productos
                        </button>
                        <button
                            onClick={() => {
                                setVista("base");
                                setBusqueda("");
                            }}
                            className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition cursor-pointer sm:flex-none ${
                                vista === "base"
                                    ? "bg-emerald-600 text-white shadow-sm"
                                    : "text-gray-600 hover:bg-gray-50"
                            }`}
                        >
                            <Layers3 size={17}/>
                            Producto base
                        </button>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                        <span className="font-semibold text-gray-800">
                            {vista === "productos"
                                ? productosFiltrados.length
                                : productosBaseFiltrados.length}
                        </span>
                        {vista === "productos"
                            ? productosFiltrados.length === 1
                                ? "producto"
                                : "productos"
                            : productosBaseFiltrados.length === 1
                            ? "producto base"
                            : "productos base"}
                    </div>
                </div>
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                    {vista === "productos" && (
                        <div className="md:hidden">
                            {productosFiltrados.length === 0 ? (
                                <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                                        <Search size={25}/>
                                    </div>
                                    <h3 className="font-semibold text-gray-800">
                                        No se encontraron productos
                                    </h3>
                                    <p className="mt-1 max-w-xs text-sm text-gray-500">
                                        Intenta buscar por nombre o clave.
                                    </p>
                                </div>
                            ) : (
                                <div className="divide-y divide-gray-100">
                                    {productosFiltrados.map((p) => {
                                        const estado = obtenerEstadoExistencia(
                                            p.stock_actual,
                                            p.stock_minimo
                                        );

                                        return (
                                            <div
                                                key={p.id}
                                                onClick={() => setProductoSeleccionado(p)}
                                                className="group cursor-pointer p-4 transition hover:bg-gray-50 active:bg-gray-100"
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="min-w-0 flex-1">
                                                        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-400">
                                                            Código
                                                        </p>
                                                        <p className="truncate text-sm font-semibold text-gray-600">
                                                            {p.codigo_barras}
                                                        </p>
                                                        <h2 className="mt-2 truncate text-base font-bold text-gray-900">
                                                            {p.nombre}
                                                        </h2>
                                                    </div>
                                                    <div
                                                        className={`shrink-0 rounded-xl border px-3 py-2 text-center ${estado.fondo} ${estado.borde}`}
                                                    >
                                                        <p className={`text-lg font-bold leading-none ${estado.color}`}>
                                                            {p.stock_actual}
                                                        </p>

                                                        <p className={`mt-1 text-[10px] font-semibold ${estado.color}`}>
                                                            {pluralizarUnidad(p.unidad_stock)}
                                                        </p>
                                                        <p className={`mt-1 text-[10px] font-semibold ${estado.color}`}>
                                                            {estado.texto}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="mt-4 grid grid-cols-2 gap-3">
                                                    <div className="rounded-lg bg-gray-50 px-3 py-2.5">
                                                        <p className="text-[11px] font-medium text-gray-400">
                                                            Precio venta
                                                        </p>
                                                        <p className="mt-0.5 text-sm font-bold text-gray-800">
                                                            ${Number(
                                                                p.precio_venta
                                                            ).toFixed(2)}
                                                        </p>
                                                    </div>
                                                    <div className="rounded-lg bg-gray-50 px-3 py-2.5">
                                                        <p className="text-[11px] font-medium text-gray-400">
                                                            Precio mayoreo
                                                        </p>
                                                        <p className="mt-0.5 text-sm font-bold text-gray-800">
                                                            ${Number(
                                                                p.precio_mayoreo
                                                            ).toFixed(2)}
                                                        </p>
                                                    </div>
                                                    <div className="rounded-lg bg-gray-50 px-3 py-2.5">
                                                        <p className="text-[11px] font-medium text-gray-400">
                                                            Impuesto
                                                        </p>
                                                        <p className="mt-0.5 text-sm font-bold text-gray-800">
                                                            {p.impuesto}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center justify-end rounded-lg bg-gray-50 px-3 py-2.5">
                                                        <span className="flex items-center gap-1 text-xs font-semibold text-blue-600">
                                                            Ver detalle
                                                            <ChevronRight size={15}/>
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                    {vista === "base" && (
                        <div className="md:hidden">
                            {productosBaseFiltrados.length === 0 ? (
                                <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                                        <Layers3 size={25}/>
                                    </div>
                                    <h3 className="font-semibold text-gray-800">
                                    </h3>
                                        No hay productos base
                                    <p className="mt-1 text-sm text-gray-500">
                                        Crea un producto base para comenzar
                                    </p>
                                </div>
                            ) : (
                                <div className="divide-y divide-gray-100">
                                    {productosBaseFiltrados.map((p) => (
                                        <div 
                                            key={p.id}
                                            onClick={() => setProductoBaseSeleccionado(p)}
                                            className="flex cursor-pointer items-center gap-4 p-4 transition hover:bg-gray-50 active:bg-gray-100"
                                        >
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                                <Boxes size={21}/>
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <h2 className="truncate text-base font-bold text-gray-900">
                                                    {p.nombre}
                                                </h2>
                                                <p className="mt-1 text-xs text-gray-500">
                                                    Productos relacionados
                                                </p>
                                            </div>
                                            <div className="flex shrink-0 items-center gap-2">
                                                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                                                    {p.total_productos}{" "}
                                                    {p.total_productos === 1
                                                        ? "producto"
                                                        : "productos"}
                                                </span>
                                                <ChevronRight size={18} className="text-gray-400"/>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                    {vista === "productos" && (
                        <div className="hidden md:block">
                            <div className="max-h-[calc(100vh-270px)] overflow-y-auto">
                                {productosFiltrados.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
                                        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                                            <Search size={25}/>
                                        </div>
                                        <h3 className="font-semibold text-gray-800">
                                            No se econtraron productos
                                        </h3>
                                        <p className="mt-1 text-sm text-gray-500">
                                            Intenta buscar por nombre o código de barras.
                                        </p>
                                    </div>
                                ) : (
                                    <table className="w-full">
                                        <thead className="sticky top-0 z-10 border-b border-gray-200 bg-gray-50">
                                            <tr>
                                                <th className="px-5 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-gray-500">
                                                    Código
                                                </th>
                                                <th className="px-5 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-gray-500">
                                                    Producto
                                                </th>
                                                <th className="px-5 py-3.5 text-right text-xs font-bold uppercase tracking-wider text-gray-500">
                                                    Venta
                                                </th>
                                                <th className="px-5 py-3.5 text-right text-xs font-bold uppercase tracking-wider text-gray-500">
                                                    Mayoreo
                                                </th>
                                                <th className="px-5 py-3.5 text-center text-xs font-bold uppercase tracking-wider text-gray-500">
                                                    Existencia
                                                </th>
                                                <th className="px-5 py-3.5 text-center text-xs font-bold uppercase tracking-wider text-gray-500">
                                                    IVA
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {productosFiltrados.map((p) => {
                                                const estado = obtenerEstadoExistencia(
                                                    p.stock_actual,
                                                    p.stock_minimo
                                                );

                                                return (
                                                    <tr
                                                        key={p.id}
                                                        onClick={() => setProductoSeleccionado(p)}
                                                        className="group cursor-pointer transition hover:bg-blue-50/40"
                                                    >
                                                        <td className="px-5 py-4">
                                                            <span className="text-sm font-semibold text-gray-500">
                                                                {p.codigo_barras}
                                                            </span>
                                                        </td>
                                                        <td className="max-w-87.5 px-5 py-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500 transition group-hover:bg-blue-100 group-hover:text-blue-600">
                                                                    <Package size={17}/>
                                                                </div>
                                                                <span className="truncate text-sm font-semibold text-gray-800">
                                                                    {p.nombre}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td className="px-5 py-4 text-right">
                                                            <span className="text-sm font-semibold text-gray-700">
                                                                ${Number(
                                                                    p.precio_venta
                                                                ).toFixed(2)}
                                                            </span>
                                                        </td>
                                                        <td className="px-5 py-4 text-right">
                                                            <span className="text-sm font-semibold text-gray-700">
                                                                ${Number(
                                                                    p.precio_mayoreo
                                                                ).toFixed(2)}
                                                            </span>
                                                        </td>
                                                        <td className="px-5 py-4 text-center">
                                                            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${estado.fondo} ${estado.borde} ${estado.color}`}>
                                                                <span className={`h-1.5 w-1.5 rounded-full ${estado.punto}`}/>
                                                                {p.stock_actual} {pluralizarUnidad(p.unidad_stock)}
                                                            </span>
                                                        </td>
                                                        <td className="px-5 py-4 text-center">
                                                            <span className="text-sm font-medium text-gray-600">
                                                                {p.impuesto}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                )
                                            })}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                    )}
                    {vista === "base" && (
                        <div className="hidden md:block">
                            <div className="max-h-[calc(100vh-270px)] overflow-y-auto">
                                {productosBaseFiltrados.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
                                        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                                            <Layers3 size={25}/>
                                        </div>
                                        <h3 className="font-semibold text-gray-800">
                                            No hay productos base.
                                        </h3>
                                        <p className="mt-1 text-sm text-gray-500">
                                            Crea un producto base para comenzar o intenta buscar con otro nombre.
                                        </p>
                                    </div>
                                ) : (
                                    <table className="w-full">
                                        <thead className="sticky top-0 z-10 border-b border-gray-200 bg-gray-50">
                                            <tr>
                                                <th className="px-5 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-gray-500">
                                                    Producto base
                                                </th>
                                                <th className="px-5 py-3.5 text-right text-xs font-bold uppercase tracking-wider text-gray-500">
                                                    Productos relacionados
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {productosBaseFiltrados.map((p) => (
                                                <tr
                                                    key={p.id}
                                                    onClick={() => setProductoBaseSeleccionado(p)}
                                                    className="group cursor-pointer transition hover:bg-emerald-50/40"
                                                >
                                                    <td className="px-5 py-4">
                                                        <div className="flex items-center gap-3">
                                                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 transition group-hover:bg-emerald-100">
                                                                <Layers3 size={17}/>
                                                            </div>
                                                            <span className="text-sm font-semibold text-gray-800">
                                                                {p.nombre}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-5 py-4 text-right">
                                                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                                                            {p.total_productos}{" "}
                                                            {p.total_productos ===
                                                            1
                                                                ? "producto"
                                                                : "productos"}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>
            {mostrarModal && (
                <ModalNuevoProducto
                    onClose={() => setMostrarModal(false)}
                    onProductoCreado={fetchProductos}
                />
            )}
            {productoSeleccionado && ( 
                <ModalDetalleProducto 
                    producto={productoSeleccionado} 
                    onClose={() => setProductoSeleccionado(null)} 
                    onUpdated={fetchProductos} 
                /> 
            )}
            {mostrarModalProductoBase && (
                <ModalNuevoProductoBase
                    onClose={() => setMostrarModalProductoBase(false)}
                    onCreated={fetchProductosBase}
                />
            )}
            {productoBaseSeleccionado && (
                <ModalDetalleProductoBase
                    producto={productoBaseSeleccionado}
                    onClose={() => setProductoBaseSeleccionado(null)}
                    onUpdated={fetchProductosBase}
                />
            )}
        </div>
    )
}