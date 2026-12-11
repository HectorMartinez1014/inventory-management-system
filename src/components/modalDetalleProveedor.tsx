import { X, Truck, HandCoins } from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
import type { PrecioProveedor, Proveedor } from "../types";
import type { ProductoProveedor } from "../types/productoProveedor";
import ModalHistorialPrecios from "./modalHistorialPrecios";
import ModalProductoProveedor from "./modalProductoProveedor";
import ModalNuevoProducto from "./modalNuevoProducto";
import { useModalEscape } from "../hooks/useModalEscape";
import { useModalScroll } from "../hooks/useModalScroll";

type Props = {
    open: boolean;
    onClose: () => void;
    proveedor: Proveedor | null;
}

export default function ModalDetalleProveedor({ open, onClose, proveedor }: Props) {
    const [precios, setPrecios] = useState<PrecioProveedor[]>([]);
    const [cargando, setCargando] = useState(false);
    const [modalHistorial, setModalHistorial] = useState(false);
    const [productoHistorial, setProductoHistorial] = useState<ProductoProveedor | null>(null);
    const [busquedaProducto, setBusquedaProducto] = useState(""); 
    const [modalProductoProveedor, setModalProductoProveedor] = useState(false);
    const [modalNuevoProducto, setModalNuevoProducto] = useState(false);
    const cerrarModal = () => {
        if (hayModalSecundarioAbierto || cargando) return;

        onClose();
    };

    const hayModalSecundarioAbierto =
        modalHistorial ||
        modalProductoProveedor ||
        modalNuevoProducto;

    useModalEscape(
        open && proveedor !== null,
        cerrarModal,
        hayModalSecundarioAbierto || cargando
    );

    useModalScroll(open && proveedor !== null);

    const cargarPrecios = useCallback(async () => {
        if (!proveedor) return;

        setCargando(true);

        const { data, error } = await supabase
            .from("precios_producto")
            .select(`
                id,
                producto_id,
                proveedor_id,
                precio,
                created_at,
                producto:productos (
                    nombre
                )    
            `)
            .eq("proveedor_id", proveedor.id)
            .order("created_at", { ascending: false });
        if (error) {
            console.error("Error al cargar proveedor:", error);
            setPrecios([]);
            setCargando(false);
            return;
        }
        setPrecios((data ?? []) as unknown as PrecioProveedor[]);
        setCargando(false);
    }, [proveedor]);

    const productosUnicos = Object.values(
        precios.reduce<Record<number, ProductoProveedor>>((acumulados, precio) => {
            if (!precio.producto) return acumulados;
            const existente = acumulados[precio.producto_id];
            if (!existente) {
                acumulados[precio.producto_id] = {
                    producto_id: precio.producto_id,
                    nombre: precio.producto.nombre,
                    precioActual: Number(precio.precio),
                    fechaActualizacion: precio.created_at,
                    cantidadHistorial: 1,
                };
            } else {
                existente.cantidadHistorial += 1;
            }
            return acumulados;
        }, {})
    )

    const productosFiltrados = productosUnicos.filter((producto) => 
        producto.nombre
            .toLowerCase()
            .includes(busquedaProducto.toLowerCase())
    );

    const abrirHistorial = (producto: ProductoProveedor) => {
        setProductoHistorial(producto);
        setModalHistorial(true);
    };

    const preciosDelProducto = productoHistorial
        ? precios.filter(
            (precio) =>
                precio.producto_id === productoHistorial.producto_id
        )
        : [];

    useEffect(() => {
        if (!open || !proveedor) return;
        void cargarPrecios();
    }, [open, proveedor, cargarPrecios]);

    useEffect(() => {
        if (!open) return;
        setBusquedaProducto("");
        setModalHistorial(false);
        setProductoHistorial(null);
    }, [open, proveedor?.id]);

    if (!open || !proveedor) return null;

    return (
        <div>
            <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            >
                <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
                    <div className="flex items-start justify-between border-b border-gray-100 p-6">
                        <div className="flex min-w-0 items-start gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-900 text-white ">
                                <Truck size={21} />
                            </div>
                            <div className="min-w-0">
                                <h2 className="truncate text-lg font-semibold text-gray-900">
                                    {proveedor.nombre}
                                </h2>
                                <div className="mt-1 flex flex-col gap-0.5 text-sm text-gray-500 sm:flex-row sm:gap-3">
                                    <span>
                                        {proveedor.telefono || "Sin teléfono"}
                                    </span>
                                    <span className="hidden text-gray-300 sm:block">
                                        •
                                    </span>
                                    <span>
                                        {proveedor.email || "Sin email"}
                                    </span>
                                </div>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={cerrarModal}
                            className="rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
                        >
                            <X size={28} />
                        </button>
                    </div>
                    <div className="overflow-y-auto p-6">
                        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <h3 className="text-base font-semibold text-gray-900">
                                    Productos
                                </h3>
                                <p className="mt-1 text-sm text-gray-500">
                                    Productos asociados a este proveedor
                                </p>
                            </div>
                            <div className="flex flex-col gap-2 sm:flex-row">
                                <div className="w-full sm:w-56">
                                    <input 
                                        type="text" 
                                        value={busquedaProducto}
                                        onChange={(e) => setBusquedaProducto(e.target.value)}
                                        placeholder="Buscar producto..."
                                        className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:ring-2 focus:ring-gray-100"    
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setModalProductoProveedor(true)}
                                    className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800"
                                >
                                    <HandCoins size={17}/>
                                    Administrar precios
                                </button>
                            </div>
                        </div>
                        <div className="overflow-hidden rounded-xl border border-gray-200">
                            <div className="hidden sm:block">
                                <table className="w-full text-sm">
                                    <thead className="border-b border-gray-200 bg-gray-50">
                                        <tr>
                                            <th className="px-4 py-3 text-left font-medium text-gray-500">
                                                Producto
                                            </th>
                                            <th className="px-4 py-3 text-right font-medium text-gray-500">
                                                Precio actual
                                            </th>
                                            <th className="px-4 py-3 font-medium text-gray-500 text-right">
                                                Historial
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {cargando ? (
                                            <tr>
                                                <td
                                                    colSpan={3}
                                                    className="px-4 py-10 text-center text-gray-500"
                                                >
                                                    Cargando productos...
                                                </td>
                                            </tr>
                                        ) : precios.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan={3}
                                                    className="px-4 py-10 text-center text-gray-500"
                                                >
                                                    Este proveedor todavía no tiene productos registrados
                                                </td>
                                            </tr>
                                        ) : (
                                            productosFiltrados.map((producto) => (
                                                <tr
                                                    key={producto.producto_id}
                                                    className="transition hover:bg-gray-50"
                                                >
                                                    <td className="px-4 py-3.5 font-medium text-gray-900">
                                                        {producto.nombre}
                                                    </td>
                                                    <td className="px-4 py-3.5  text-right font-medium text-gray-900">
                                                        ${producto.precioActual.toFixed(2)}
                                                    </td>
                                                    <td className="px-4 py-3.5 text-right text-gray-500">
                                                        <button
                                                            type="button"
                                                            onClick={() => abrirHistorial(producto)}
                                                            className="rounded-lg px-3 py-1.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 cursor-pointer"
                                                        >
                                                            {producto.cantidadHistorial}{" "}
                                                            {producto.cantidadHistorial === 1
                                                                ? "registro"
                                                                : "registros"
                                                            }
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>

                            </div>
                            <div className="divide-y divide-gray-100 sm:hidden">
                                {cargando ? (
                                    <div className="px-4 py-10 text-center text-gray-500">
                                        Cargando productos...
                                    </div>
                                ) : precios.length === 0 ? (
                                    <div className="px-4 py-10 text-center text-gray-500">
                                        Este proveedor todavía no tiene productos registrados
                                    </div>
                                ) : (
                                    productosFiltrados.map((producto) => (
                                        <div
                                            key={producto.producto_id}
                                            className="flex items-center justify-between gap-4 p-4"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate font-medium text-gray-900">
                                                    {producto.nombre}
                                                </p>
                                                <p className="mt-1 text-sm text-gray-500">
                                                    Precio actual
                                                </p>
                                                <p className="font-semibold text-gray-900">
                                                    ${producto.precioActual.toFixed(2)}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => abrirHistorial(producto)}
                                                className="shrink-0 rounded-lg bg-gray-50 px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
                                            >
                                                {producto.cantidadHistorial}{" "}
                                                {producto.cantidadHistorial === 1
                                                    ? "registro"
                                                    : "registros"
                                                }
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
                
            </div>
            <ModalHistorialPrecios
                open={modalHistorial}
                productoNombre={productoHistorial?.nombre ?? ""}
                precios={preciosDelProducto}
                onClose={() => {
                    setModalHistorial(false);
                    setProductoHistorial(null);
                }}
            />
            <ModalProductoProveedor
                open={modalProductoProveedor}
                proveedorId={proveedor.id}
                proveedorNombre={proveedor.nombre}
                onClose={() => setModalProductoProveedor(false)}
                onSave={() => void cargarPrecios()}
                onCreateItem={() => {
                    setModalProductoProveedor(false);
                    setModalNuevoProducto(true);
                }}
            />
            {modalNuevoProducto && (
                <ModalNuevoProducto
                    onClose={() => setModalNuevoProducto(false)}
                    onProductoCreado={() => {
                        setModalNuevoProducto(false);
                        void cargarPrecios();
                    }}
                />
            )}
        </div>
    )
}