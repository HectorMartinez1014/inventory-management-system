import { useEffect, useState } from "react";
import { Search, Package, AlertTriangle, XCircle, Eye, History, Store,  PackageCheck } from "lucide-react";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";
import type { StockBodega } from "../types";
import ModalDetalleInventario from "../components/modalDetalleInventario";
import ModalAjusteInventario from "../components/modalAjusteInventario";
import ModalHistorialMovimientos from "../components/modalHistorialMovimientos";
import ModalProveedoresProducto from "../components/modalProveedoresProductos";

export default function Inventario() {
    const [productos, setProductos] = useState<StockBodega[]>([]);
    const [cargando, setCargando] = useState(false);
    const [busqueda, setBusqueda] = useState("");
    const [filtroEstado, setFiltroEstado] = useState<"todos" | "normal" | "bajo" | "agotado">("todos");
    const [productoSeleccionado, setProductoSeleccionado] = useState<number | null>(null);
    const [modalDetalle, setModalDetalle] = useState(false);
    const [productoAjuste, setProductoAjuste] = useState<StockBodega | null>(null);
    const [historialOpen, setHistorialOpen] = useState(false);
    const [proveedores, setProveedores] = useState< { id: number; nombre: string }[] >([]);
    const [filtroProveedor, setFiltroProveedor] = useState("todos");
    const [productosProveedor, setProductosProveedor] = useState<number[]>([]);
    const [modalProveedores, setModalProveedores] = useState(false);
    const [productosProveedores, setProductosProveedores] = useState<StockBodega | null>(null);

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
        
        const coincideProveedor =
            filtroProveedor === "todos" ||
            productosProveedor.includes(producto.id);

        return coincideBusqueda && coincideEstado && coincideProveedor;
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

    useEffect(() => {
        const cargarProveedores = async () => {
            const { data, error } = await supabase
                .from("proveedores")
                .select("id, nombre")
                .eq("activo", true)
                .order("nombre", { ascending: true });

            if (error) {
                console.error("Error al cargar proveedores", error);
                toast.error("No se pudieron cargar los proveedores");
                return;
            }
            setProveedores(data ?? []);
        };
        void cargarProveedores();
    }, []);

    useEffect(() => {
        let cancelado = false;

        const cargarProductosProveedor = async () => {
            if (filtroProveedor === "todos") {
                setProductosProveedor([]);
                return;
            }
            const proveedorId = Number(filtroProveedor);

            if (!Number.isInteger(proveedorId)) {
                setProductosProveedor([]);
                return;
            }
            setProductosProveedor([]);

            const { data, error } = await supabase
                .from("precios_proveedores_productos")
                .select("producto_id")
                .eq("proveedor_id", proveedorId);

            if (cancelado) return;

            if (error) {
                console.error("Error al filtrar los productos por proveedor:", error);
                toast.error("No se pudieron filtrar los productos");
                return;
            }
            setProductosProveedor([
                ...new Set((data ?? []).map((item) => item.producto_id)),
            ]);
        };

        void cargarProductosProveedor();
        return () => {
            cancelado = true;
        };
    }, [filtroProveedor])


    return (
        <div className="min-h-[calc(100vh-48px)] p-4 sm:p-6">
            <div className="flex flex-col gap-4">

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                    <div>

                        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                            Inventario
                        </h1>
                        <p className="mt-1 text-sm text-gray-500">
                            Control de existencias de la bodega
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setHistorialOpen(true)}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 hover:text-gray-900 sm:w-auto"
                    >
                        <History size={18} />
                        Historial
                    </button>

                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div
                        onClick={() => setFiltroEstado("todos")}
                        className="cursor-pointer rounded-2xl border border-gray-200/70 bg-white p-5 transition hover:border-blue-200 hover:shadow-sm"
                    >
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-500">
                                    Productos
                                </p>

                                <p className="mt-2 text-3xl font-bold tracking-tight text-gray-900">
                                    {productosActivos.length}
                                </p>
                            </div>

                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50">
                                <Package size={21} className="text-blue-600" />
                            </div>
                        </div>
                    </div>
                    <div
                        onClick={() => setFiltroEstado("bajo")}
                        className={`cursor-pointer rounded-2xl border bg-white p-5 transition hover:shadow-sm ${filtroEstado === "bajo"
                                ? "border-amber-300 ring-2 ring-amber-100"
                                : "border-gray-200/70 hover:border-amber-200"
                            }`}
                    >
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-500">
                                    Stock bajo
                                </p>

                                <p className="mt-2 text-3xl font-bold tracking-tight text-gray-900">
                                    {productosBajoStock.length}
                                </p>

                            </div>

                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50">
                                <AlertTriangle size={21} className="text-amber-600" />
                            </div>
                        </div>
                    </div>
                    <div
                        onClick={() => setFiltroEstado("agotado")}
                        className={`cursor-pointer rounded-2xl border bg-white p-5 transition hover:shadow-sm ${filtroEstado === "agotado"
                                ? "border-red-300 ring-2 ring-red-100"
                                : "border-gray-200/70 hover:border-red-200"
                            }`}
                    >
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-500">
                                    Agotados
                                </p>

                                <p className="mt-2 text-3xl font-bold tracking-tight text-gray-900">
                                    {productosAgotados.length}
                                </p>

                            </div>

                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50">
                                <XCircle size={21} className="text-red-600" />
                            </div>
                        </div>
                    </div>
                </div>
                <div className="rounded-2xl border border-gray-200/70 bg-white p-4">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
                        <div className="flex-1">
                            <label className="mb-1.5 block text-xs font-medium text-gray-600">Buscar</label>
                            <div className="relative">
                                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input
                                    type="text"
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                    placeholder="Buscar por nombre o código..."
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50/50 py-3 pl-10 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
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
                        <div className="w-full lg:w-60">
                            <label className="mb-1.5 block text-sm font-medium text-gray-600">Proveedor</label>
                            <select
                                value={filtroProveedor}
                                onChange={(e) => setFiltroProveedor(e.target.value)}
                                className="w-full cursor-pointer rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                            >
                                <option value="todos">Todos los proveedores</option>
                                {proveedores.map((proveedor) => (
                                    <option key={proveedor.id} value={String(proveedor.id)}>
                                        {proveedor.nombre}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>
                <div className="rounded-2xl bg-white shadow-md">
                    <div className="border-b border-gray-100 px-5 py-4">
                        <h2 className="text-base font-semibold text-gray-900">
                            Inventario
                        </h2>
                        {!cargando && (
                            <p className="mt-0.5 text-xs text-gray-400">
                                Mostrando {productosFiltrados.length}{" "}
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
                                <Search size={22} className="text-gray-400" />

                            </div>
                            <p className="font-medium text-gray-500">
                                No se encontraron productos
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full text-sm">
                                    <thead className="border-b border-gray-200 bg-gray-50">
                                        <tr>
                                            <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-400">
                                                Producto
                                            </th>
                                            <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-400">
                                                Stock
                                            </th>
                                            <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-400">
                                                Minimo
                                            </th>
                                            <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-400">
                                                Objetivo
                                            </th>
                                            <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-400">
                                                Estado
                                            </th>
                                            <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-400">
                                                Detalle
                                            </th>
                                            <th className="px-5 py-3 text-center text-xs font-semibold uppercase tracking-wide text-gray-400">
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
                                                    <td className="px-5 py-4">
                                                        <div className="font-medium text-gray-900">
                                                            {producto.nombre}
                                                        </div>
                                                        <div className="mt-0.5 text-xs text-gray-400">
                                                            {producto.codigo_barras || "Sin código"}
                                                        </div>
                                                    </td>
                                                    <td className="px-5 py-4 text-left font-semibold text-gray-900">
                                                        {formatearCantidad(
                                                            producto.stock_actual
                                                        )}{" "}
                                                        <span>
                                                            {producto.unidad_stock}{producto.stock_actual !== 1 && (producto.unidad_stock != "kg") ? "s" : ""}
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
                                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">
                                                                <XCircle size={14} />
                                                                Agotado
                                                            </span>
                                                        ) : bajo ? (
                                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                                                                <AlertTriangle size={14} />
                                                                Stock bajo
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                                                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                                                Normal
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-4 text-center">
                                                        <button
                                                            type="button"
                                                            onClick={() => abrirDetalle(producto.id)}
                                                            title="Ver detalle"
                                                            className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-gray-200 p-2 text-gray-500 transition hover:border-gray-300 hover:bg-gray-50 hover:text-gray-900"
                                                            >
                                                                <Eye size={17} />
                                                        </button>
                                                    </td>
                                                    <td className="px-5 py-4 text-center">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setProductosProveedores(producto);
                                                                setModalProveedores(true);
                                                            }}
                                                            title="Consultar proveedores y precios"
                                                            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-100 lg:mr-2 mb-2"
                                                        >
                                                            <Store size={15}/>
                                                            Precios
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setProductoAjuste(producto)}
                                                            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-black px-3 py-2 text-sm font-medium text-white transition hover:bg-gray-700"
                                                        >
                                                            <PackageCheck size={15}/>
                                                            Ajustar
                                                        </button>
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                            <div className="space-y-3 p-4 md:hidden">
                                {productosFiltrados.map((producto) => {
                                    const agotado = producto.stock_actual <= 0;
                                    const bajo = !agotado && producto.stock_actual <= producto.stock_minimo;

                                    return (
                                        <div
                                            key={producto.id}
                                            className="rounded-2xl border border-gray-200/70 bg-white p-4"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="truncate font-semibold text-gray-900">
                                                        {producto.nombre}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-gray-400">
                                                        {producto.codigo_barras || "Sin código"}
                                                    </p>
                                                </div>
                                                {agotado ? (
                                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700">
                                                        <XCircle size={14} />
                                                        Agotado
                                                    </span>
                                                ) : bajo ? (
                                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                                                        <AlertTriangle size={14} />
                                                        Stock bajo
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                                        Normal
                                                    </span>
                                                )}
                                            </div>
                                            <div className="mt-4 grid grid-cols-3 gap-2">
                                                <div className="rounded-xl bg-gray-50 p-3">
                                                    <p className="text-[11px] font-medium text-gray-400">
                                                        Stock
                                                    </p>
                                                    <p className="mt-1 text-sm font-semibold text-gray-900">
                                                        {formatearCantidad(producto.stock_actual)}{" "}
                                                        {producto.unidad_stock}
                                                        {producto.stock_actual !== 1 ? "s" : ""}
                                                    </p>
                                                </div>
                                                <div className="rounded-xl bg-gray-50 p-3">
                                                    <p className="text-[11px] font-medium text-gray-400">
                                                        Mínimo
                                                    </p>
                                                    <p className="mt-1 text-sm font-semibold text-gray-900">
                                                        {formatearCantidad(producto.stock_minimo)}
                                                    </p>
                                                </div>
                                                <div className="rounded-xl bg-gray-50 p-3">
                                                    <p className="text-[11px] font-medium text-gray-400">
                                                        Objetivo
                                                    </p>
                                                    <p className="mt-1 text-sm font-semibold text-gray-900">
                                                        {formatearCantidad(producto.stock_objetivo)}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-gray-100 pt-3">
                                                <button
                                                    type="button"
                                                    onClick={() => abrirDetalle(producto.id)}
                                                    className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                                                >
                                                    <Eye size={16} />
                                                    Ver detalle
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => setProductoAjuste(producto)}
                                                    className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gray-900 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800"
                                                >
                                                    <PackageCheck size={15} />
                                                    Ajustar
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setProductosProveedores(producto);
                                                        setModalProveedores(true);
                                                    }}
                                                    title="Consultar proveedores y precios"
                                                    className="col-span-2 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm font-medium text-blue-700 transition hover:bg-blue-100"
                                                >
                                                    <Store size={15} />
                                                    Consultar proveedores y precios
                                                </button>
                                            </div>
                                        </div>
                                    );

                                })}
                            </div>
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
            <ModalProveedoresProducto
                open={modalProveedores}
                producto={productosProveedores}
                onClose={() => {
                    setModalProveedores(false);
                    setProductosProveedores(null);
                }}
            />
        </div>
    );
}