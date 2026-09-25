
import { Package, X } from "lucide-react";
import type { PropuestaCompra } from "../types";

type ProductoListaCompra = PropuestaCompra & {
    cantidad: number;
};

type Props = {
    open: boolean;
    onClose: () => void;
    productos: ProductoListaCompra[];
    nombreLista: string;
    costoEstimado: number;
    onConfirm: () => void;
    modoEdicion: boolean;
};

export default function ModalConfirmarListaCompra({
    open,
    onClose,
    productos,
    nombreLista,
    costoEstimado,
    onConfirm,
    modoEdicion,
}: Props) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-4">
            <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-4 sm:px-5">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50">
                            <Package size={20} className="text-blue-600" />
                        </div>

                        <div className="min-w-0">
                            <h2 className="text-base font-bold text-gray-900 sm:text-lg">
                                {modoEdicion
                                    ? "Guardar cambios"
                                    : "Generar lista de compra"}
                            </h2>

                            <p className="mt-0.5 text-xs text-gray-500 sm:text-sm">
                                {modoEdicion
                                    ? "Revisa los cambios antes de actualizar la lista"
                                    : "Revisa los productos antes de generar la lista"
                                }
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="ml-3 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-900"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Información de la lista */}
                <div className="border-b border-gray-100 bg-gray-50/50 px-4 py-3 sm:px-5">
                    <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                                Lista
                            </p>

                            <p className="mt-0.5 truncate text-sm font-semibold text-gray-900 sm:text-base">
                                {nombreLista}
                            </p>
                        </div>

                        <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-medium text-gray-600 ring-1 ring-gray-200">
                            {productos.length}{" "}
                            {productos.length === 1
                                ? "producto"
                                : "productos"}
                        </span>
                    </div>
                </div>

                {/* Productos */}
                <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
                    {/* Desktop */}
                    <div className="hidden overflow-hidden rounded-xl border border-gray-200 md:block">
                        <table className="w-full text-sm">
                            <thead className="border-b border-gray-200 bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        Producto
                                    </th>

                                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        Cantidad
                                    </th>

                                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        Precio
                                    </th>

                                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        Importe
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {productos.map((producto) => {
                                    const precio = producto.precio_ultimo ?? 0;
                                    const importe = producto.cantidad * precio;

                                    return (
                                        <tr
                                            key={producto.producto_id}
                                            className="transition hover:bg-gray-50"
                                        >
                                            <td className="px-4 py-3">
                                                <p className="font-medium text-gray-900">
                                                    {producto.nombre}
                                                </p>

                                                {producto.codigo_barras && (
                                                    <p className="mt-0.5 text-xs text-gray-400">
                                                        {producto.codigo_barras}
                                                    </p>
                                                )}
                                            </td>

                                            <td className="px-4 py-3 text-right text-gray-700">
                                                {Number(
                                                    producto.cantidad
                                                ).toLocaleString("es-MX")}{" "}
                                                {producto.unidad_compra ??
                                                    producto.unidad_stock}
                                                {producto.cantidad !== 1 &&
                                                producto.unidad_compra !== "kg"
                                                    ? "s"
                                                    : ""}
                                            </td>

                                            <td className="px-4 py-3 text-right text-gray-600">
                                                {precio.toLocaleString(
                                                    "es-MX",
                                                    {
                                                        style: "currency",
                                                        currency: "MXN",
                                                    }
                                                )}
                                            </td>

                                            <td className="px-4 py-3 text-right font-semibold text-gray-900">
                                                {importe.toLocaleString(
                                                    "es-MX",
                                                    {
                                                        style: "currency",
                                                        currency: "MXN",
                                                    }
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile */}
                    <div className="space-y-3 md:hidden">
                        {productos.map((producto) => {
                            const precio = producto.precio_ultimo ?? 0;
                            const importe = producto.cantidad * precio;

                            return (
                                <div
                                    key={producto.producto_id}
                                    className="rounded-xl border border-gray-200 bg-white p-4"
                                >
                                    <div className="min-w-0">
                                        <p className="font-semibold text-gray-900">
                                            {producto.nombre}
                                        </p>

                                        {producto.codigo_barras && (
                                            <p className="mt-0.5 text-xs text-gray-400">
                                                {producto.codigo_barras}
                                            </p>
                                        )}
                                    </div>

                                    <div className="mt-4 grid grid-cols-2 gap-2">
                                        <div className="rounded-lg bg-gray-50 px-3 py-2.5">
                                            <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                                                Cantidad
                                            </p>

                                            <p className="mt-0.5 text-sm font-semibold text-gray-800">
                                                {Number(
                                                    producto.cantidad
                                                ).toLocaleString("es-MX")}{" "}
                                                {producto.unidad_compra ??
                                                    producto.unidad_stock}
                                                {producto.cantidad !== 1 &&
                                                producto.unidad_compra !== "kg"
                                                    ? "s"
                                                    : ""}
                                            </p>
                                        </div>

                                        <div className="rounded-lg bg-gray-50 px-3 py-2.5 text-right">
                                            <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                                                Precio
                                            </p>

                                            <p className="mt-0.5 text-sm font-semibold text-gray-800">
                                                {precio.toLocaleString(
                                                    "es-MX",
                                                    {
                                                        style: "currency",
                                                        currency: "MXN",
                                                    }
                                                )}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3">
                                        <span className="text-sm text-gray-500">
                                            Importe
                                        </span>

                                        <span className="text-base font-bold text-gray-900">
                                            {importe.toLocaleString("es-MX", {
                                                style: "currency",
                                                currency: "MXN",
                                            })}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Footer */}
                <div className="border-t border-gray-100 bg-white px-4 py-4 sm:px-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                Costo estimado
                            </p>

                            <p className="mt-0.5 text-xl font-bold text-gray-900 sm:text-2xl">
                                {costoEstimado.toLocaleString("es-MX", {
                                    style: "currency",
                                    currency: "MXN",
                                })}
                            </p>
                        </div>

                        <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
                            <button
                                type="button"
                                onClick={onClose}
                                className="w-full cursor-pointer rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 sm:w-auto"
                            >
                                Cancelar
                            </button>

                            <button
                                type="button"
                                onClick={onConfirm}
                                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 sm:w-auto"
                            >
                                <Package size={17} />
                                {modoEdicion ? "Guardar cambios" : "Generar lista"}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
