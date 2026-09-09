import { useEffect, useState } from "react"
import { X, RefreshCw, Package } from "lucide-react"
import toast from "react-hot-toast"
import { supabase } from "../lib/supabase"
import type { DetalleListaCompra, HistorialListasCompras } from "../types"

type Props = {
    open: boolean;
    lista: HistorialListasCompras | null;
    onClose: () => void;
    onEstadoActualizado: (
        listaId: number,
        nuevoEstado: "completada" | "cancelada"
    ) => void;
};

export default function ModalDetalleListaCompra({ open, lista, onClose, onEstadoActualizado }:Props) {
    const [detalle, setDetalle] = useState<DetalleListaCompra[]>([]);
    const [cargando, setCargando] = useState(false);

    useEffect(() => {
        if (!open || !lista) return;
        const cargarDetalle = async () => {
            setCargando(true);;
            const { data, error } = await supabase.rpc(
                "obtener_detalle_lista_compra",
                {
                    p_lista_id: lista.id,
                }
            );
            if (error) {
                console.error("Error al cargar detalle:", error);
                toast.error("No se pudo cargar el detalle")
                setDetalle([]);
                setCargando(false);
                return; 
            }
            setDetalle(data ?? []);
            setCargando(false);
        };
        void cargarDetalle();
    }, [open, lista]);

    const actualizarEstado = async (nuevoEstado: "completada" | "cancelada") => {
        if (!lista) return;

        const mensaje = 
            nuevoEstado === "completada"
                ? "¿Marcar esta lista como completada?"
                : "¿Cancelar esta lista de compra?"
        if (!window.confirm(mensaje)) {
            return;
        }

        const { error } = await supabase.rpc(
            "actualizar_estado_lista_compra",
            {
                p_lista_id: lista.id,
                p_estado: nuevoEstado,
            }
        );

        if (error) {
            console.error("Error al actualizar estado:", error);
            toast.error("No se pudo actualizar el estado");
            return;
        }
        toast.success(
            nuevoEstado === "completada"
                ? "Lista marcada como completada"
                : "Lista cancelada"
        );
        onEstadoActualizado(lista.id, nuevoEstado)

    }   

    if (!open || !lista) return null;

    const formatearMoneda = (valor: number | null) => {
        return Number(valor ?? 0).toLocaleString("es-MX", {
            style: "currency",
            currency: "MXN",
        });
    };

    const formatearFecha = (fecha: string) => {
        return new Date(fecha).toLocaleString("es-MX", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };

    const total = detalle.reduce(
        (acumulado, producto) => 
            acumulado + Number(producto.importe ?? 0),
        0
    );

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
                <div className="flex items-start justify-between border-b border-gray-200 px-6 py-5">
                    <div>
                        <div className="flex items-center gap-3">
                            <h2 className="text-xl font-semibold text-gray-900">
                                Lista #{lista.id}
                            </h2>
                            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                                {lista.estado}
                            </span>
                        </div>
                        <div className="mt-2 space-y-1 text-sm text-gray-500">
                            <p>
                                <span className="font-medium text-gray-700">
                                    Proveedor:
                                </span>{" "}    
                                {lista.proveedor_nombre}
                            </p>
                            <p>
                                <span className="font-medium text-gray-700">
                                    Generada:
                                </span>{" "}
                                {formatearFecha(lista.fecha_generacion)}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 cursor-pointer"
                    >
                        <X size={20}/>
                    </button>
                </div>
                <div className="min-h-0 flex-1 overflow-auto">
                    {cargando ? (
                    <div className="flex min-h-75 items-center justify-center">
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                            <RefreshCw size={20} className="animate-spin"/>
                            Cargando productos...
                        </div>
                    </div>
                    ) : detalle.length === 0 ? (
                        <div className="flex min-h-75 flex-col items-center justify-center">
                            <Package size={40} className="text-gray-300"/>
                            <p className="mt-3 text-sm text-gray-500">
                                Esta lista no tiene productos.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="sticky top-0 border-b border-gray-200 bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                            Producto
                                        </th>
                                        <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                            Cantidad
                                        </th>
                                        <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                            Unidad
                                        </th>
                                        <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                            Precio
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                                            Importe
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {detalle.map((producto) => (
                                        <tr
                                            key={producto.id}
                                            className="hover:bg-gray-50"
                                        >
                                            <td className="px-6 py-4">
                                                <span className="text-sm font-medium text-gray-900">
                                                    {producto.nombre_producto}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-700">
                                                {Number(producto.cantidad).toLocaleString(
                                                    "es-MX"
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600">
                                                {producto.unidad_compra}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-700">
                                                {producto.precio_unitario === null
                                                    ? "Sin precio"
                                                    : formatearMoneda(
                                                        producto.precio_unitario
                                                    )}
                                            </td>
                                            <td className="px-6 py-4 text-right text-sm font-medium text-gray-900">
                                                {formatearMoneda(producto.importe)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
                <div className="flex flex-col gap-4 border-t border-gray-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-sm text-gray-500">
                        {detalle.length}{" "}
                        {detalle.length === 1 ? "producto" : "productos"}
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <div className="text-right">
                            <p className="text-xs text-gray-500">
                                Total estimado
                            </p>
                            <p className="text-xl font-semibold text-gray-900">
                                {formatearMoneda(total)}
                            </p>
                        </div>
                        {lista.estado === "generada" && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => void actualizarEstado("cancelada")}
                                    className="rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 cursor-pointer"
                                >
                                    Cancelar lista
                                </button>
                                <button
                                    type="button"
                                    onClick={() => void actualizarEstado("completada")}
                                    className="rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 cursor-pointer"
                                >
                                    Marcar como completada
                                </button>
                            </>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer"
                        >
                            Cerrar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}