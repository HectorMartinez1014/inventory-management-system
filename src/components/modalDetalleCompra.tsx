import type { Compra } from "../types"
import { X, ShoppingCart } from "lucide-react"
import { supabase } from "../lib/supabase"
import toast from "react-hot-toast"
import { useState, useEffect } from "react"

type Props = {
    open: boolean;
    compraId: number | null;
    onClose: () => void;
}

export default function ModalDetalleCompra({open, compraId, onClose}:Props) {
    const [compra, setCompra] = useState<Compra | null>(null);
    const [cargando, setCargando] = useState(false);

    useEffect(() => {
        if (!open || !compraId) return;

        const cargarCompra = async () => {
            setCargando(true);
            const { data, error } = await supabase
                .from("compras")
                .select(`
                    id,
                    proveedor_id,
                    folio,
                    observaciones,
                    total,
                    created_at,
                    proveedor:proveedores (
                        nombre
                    ),
                    detalles:detalle_compra (
                        id,
                        producto_id,
                        cantidad,
                        precio,
                        factor_compra,
                        peso_total,
                        producto:productos (
                            nombre,
                            unidad_compra,
                            requiere_peso
                        )
                    )    
                `)
                .eq("id", compraId)
                .single();
            if (error) {
                console.error("Error al cargar detalle de compra:", error);
                toast.error("Error al cargar la compra");
                setCompra(null);
                setCargando(false);
                return;
            }
            setCompra(data as unknown as Compra)
            setCargando(false);
        };
        void cargarCompra();
    }, [open, compraId]);

    useEffect(() => {
        if (!open) {
            setCompra(null);
        }
    }, [open]);

    if (!open || !compraId) return null;

    const formatearFecha = (fecha: string) => {
        return new Date(fecha).toLocaleString("es-MX", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };
    
    return(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={(e) => {
                if (e.target === e.currentTarget) {
                    onClose()
                }
            }}
        >
            <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
                <div className="flex items-start justify-between border-b border-gray-100 p-6">
                    <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-900 text-white">
                            <ShoppingCart size={21}/>
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-lg font-semibold text-gray-900">
                                Detalle compra
                            </h2>
                            {compra && (
                                <p className="mt-1 truncate text-sm text-gray-500">
                                    {compra.proveedor?.nombre ?? "Sin proveedor"}
                                </p>
                            )}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="shrink-0 cursor-pointer rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                    >
                        <X size={28}/>
                    </button>
                </div>
                <div className="overflow-y-auto p-6">
                    {cargando ? (
                        <div className="py-12 text-center text-gray-500">
                            Cargando compra...
                        </div>
                    ) : !compra ? (
                        <div className="py-12 text-center text-gray-500">
                            No se encontro la compra
                        </div>
                    ) : (
                        <>
                            <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                <div className="rounded-xl bg-gray-50 p-4">
                                    <p className="text-xs sm:text-base font-medium text-gray-500">
                                        Proveedor
                                    </p>
                                    <p className="mt-1 sm:text-xl truncate font-semibold text-gray-900">
                                        {compra.proveedor?.nombre ?? "Sin proveedor"}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-gray-50 p-4">
                                    <p className="text-xs sm:text-base font-medium text-gray-500">
                                        Fecha
                                    </p>
                                    <p className="mt-1 font-semibold text-gray-900">
                                        {formatearFecha(compra.created_at)}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-gray-50 p-4">
                                    <p className="text-xs sm:text-base font-medium text-gray-500">
                                        Folio
                                    </p>
                                    <p className="mt-1 truncate font-semibold text-gray-900 sm:text-xl">
                                        {compra.folio || "Sin folio"}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-gray-50 p-4">
                                    <p className="text-xs sm:text-base font-medium text-gray-500">
                                        Total
                                    </p>
                                    <p className="mt-1 font-semibold text-green-700 sm:text-xl">
                                        ${(Number(compra.total) || 0).toFixed(2)}
                                    </p>
                                </div>
                            </div>
                            {compra.observaciones && (
                                <div className="mb-6 rounded-xl border border-gray-200 p-4">
                                    <p className="text-xs font-medium text-gray-500 ">
                                        Observaciones
                                    </p>
                                    <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">
                                        {compra.observaciones}
                                    </p>
                                </div>
                            )}
                            <div>
                                <div className="mb-3">
                                    <h3 className="text-base font-semibold text-gray-900">
                                        Productos
                                    </h3>
                                    <p className="mt-1 text-sm text-gray-500">
                                        Productos incluidos en esta compra
                                    </p>
                                </div>
                                <div className="overflow-hidden rounded-xl border border-gray-200">
                                    <div className="hidden overflow-x-auto sm:block">
                                        <table className="w-full text-sm">
                                            <thead className="border-b border-gray-200 bg-gray-50">
                                                <tr>
                                                    <th className="px-4 py-3 text-left font-medium text-gray-500">
                                                        Producto
                                                    </th>
                                                    <th className="px-4 py-3 text-center font-medium text-gray-500">
                                                        Cantidad
                                                    </th>
                                                    <th className="px-4 py-3 text-center font-medium text-gray-500">
                                                        Precio
                                                    </th>
                                                    <th className="px-4 py-3 text-right font-medium text-gray-500">
                                                        Conversión
                                                    </th>
                                                    <th className="px-4 py-3 text-right font-medium text-gray-500">
                                                        Subtotal
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {compra.detalles.map((detalle) => {
                                                    const cantidad = Number(detalle.cantidad);
                                                    const precio = Number(detalle.precio);
                                                    const pesoTotal =
                                                        detalle.peso_total !== null
                                                            ? Number(detalle.peso_total)
                                                            : null;

                                                    const subtotal =
                                                        detalle.producto?.requiere_peso &&
                                                        pesoTotal !== null
                                                            ? pesoTotal * precio
                                                            : cantidad * precio;
                                                    return (
                                                        <tr
                                                            key={detalle.id}
                                                            className="transition hover:bg-gray-50"
                                                        >
                                                            <td className="px-4 py-3.5">
                                                                <p className="font-medium text-gray-900">
                                                                    {detalle.producto?.nombre ?? "Producto eliminado"}
                                                                </p>
                                                                {pesoTotal !== null && (
                                                                    <p className="mt-1 text-xs text-gray-500">
                                                                        Peso total:{" "}
                                                                        {pesoTotal.toFixed(2)} Kg
                                                                    </p>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3.5 text-center text-gray-700">
                                                                {cantidad}{" "}
                                                                {detalle.producto?.unidad_compra ?? ""}{cantidad != 1 && (detalle.producto?.unidad_compra != "kg") ? "s" : ""}
                                                            </td>
                                                            <td className="px-4 py-3.5 text-center text-gray-700">
                                                                ${precio.toFixed(2)}
                                                            </td>
                                                            <td className="px-4 py-3.5 text-right text-gray-500">
                                                                ×{Number(
                                                                    detalle.factor_compra ?? 1
                                                                ).toFixed(2)}
                                                            </td>
                                                            <td className="px-4 py-3.5 text-right font-semibold text-gray-900">
                                                                ${subtotal.toFixed(2)}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>
                                        </table>
                                    </div>
                                    <div className="divide-y divide-gray-100 sm:hidden">
                                        {compra.detalles.map((detalle) => {
                                            const cantidad = Number(detalle.cantidad);
                                            const precio = Number(detalle.precio);
                                            const pesoTotal =
                                                detalle.peso_total !== null
                                                    ? Number(detalle.peso_total)
                                                    : null;

                                            const subtotal =
                                                detalle.producto?.requiere_peso &&
                                                    pesoTotal !== null
                                                        ? pesoTotal * precio
                                                        : cantidad * precio;

                                            return(
                                                <div
                                                    key={detalle.id}
                                                    className="p-4"
                                                >
                                                    <div className="flex items-start justify-between gap-4">
                                                        <div className="min-w-0">
                                                            <p className="font-medium text-gray-900">
                                                                {detalle.producto?.nombre ??
                                                                    "Producto eliminado"
                                                                }
                                                            </p>
                                                            <p className="mt-1 text-sm text-gray-500">
                                                                {cantidad}{" "}
                                                                {detalle.producto?.unidad_compra ?? ""}{cantidad != 1 && (detalle.producto?.unidad_compra != "kg") ? "s" : ""}
                                                                {" × "}
                                                                ${precio.toFixed(2)}
                                                            </p>
                                                            {pesoTotal !== null && (
                                                                <p className="mt-1 text-xs text-gray-500">
                                                                    Peso total:{" "}
                                                                    {pesoTotal.toFixed(2)}Kg
                                                                </p>
                                                            )}
                                                            <p className="mt-1 text-xs text-gray-400">
                                                                Factor compra:{" "}
                                                                {Number(
                                                                    detalle.factor_compra ?? 1
                                                                ).toFixed(2)}
                                                            </p>
                                                        </div>
                                                        <p className="shrink-0 font-semibold text-gray-900">
                                                            ${subtotal.toFixed(2)}
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                            <div className="mt-6 flex items-center justify-between rounded-xl bg-gray-50 p-4">
                                <span className="font-semibold text-gray-700">
                                    Total de la compra
                                </span>
                                <span className="text-xl font-bold text-green-700">
                                    ${(Number(compra.total) || 0).toFixed(2)}
                                </span>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}