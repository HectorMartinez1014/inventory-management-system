import { Package, X } from "lucide-react";
import type { PropuestaCompra } from "../types";

type ProductoListaCompra = PropuestaCompra & {
    cantidad: number;
}

type Props = {
    open: boolean;
    onClose: () => void;
    productos: ProductoListaCompra[];
    nombreLista: string;
    costoEstimado: number;
    onConfirm: () => void;
}

export default function ModalConfirmarListaCompra({open, onClose, productos, nombreLista, costoEstimado, onConfirm}:Props) {

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100">
                            <Package size={20} className="text-gray-600"/>
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-900">
                                Generar lista de compra
                            </h2>
                            <p className="text-sm text-gray-500">
                                Revisa los productos antes de generar la lista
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
                <div className="border-b border-gray-100 px-5 py-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                        Lista
                    </p>
                    <p className="mt-1 text-base font-semibold text-gray-900">
                        {nombreLista}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                        {productos.length}{" "}
                        {productos.length === 1 ? "producto" : "productos"}
                    </p>
                </div>
                <div className="flex-1 overflow-y-auto p-5">
                    <div className="overflow-hidden rounded-xl border border-gray-200">
                        <table className="w-full text-sm">
                            <thead className="border-b border-gray-200 bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left font-medium text-gray-500">
                                        Producto
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium text-gray-500">
                                        Cantidad
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium text-gray-500">
                                        Precio
                                    </th>
                                    <th className="px-4 py-3 text-right font-medium text-gray-500">
                                        Importe
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {productos.map((producto) => {
                                    const precio =
                                        producto.precio_ultimo ?? 0;

                                    const importe =
                                        producto.cantidad * precio;
                                    
                                        return (
                                            <tr key={producto.producto_id}>
                                                <td className="px-4 py-3">
                                                    <p className="font-medium text-gray-900">
                                                        {producto.nombre}
                                                    </p>
                                                    {producto.codigo_barras && (
                                                        <p className="mt-0.5 text-xs text-gray-500">
                                                            {producto.codigo_barras}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-right text-gray-700">
                                                    {Number(
                                                        producto.cantidad
                                                    ).toLocaleString("es-MX")}{" "}
                                                    {producto.unidad_compra ??
                                                        producto.unidad_stock}{producto.cantidad !== 1 && producto.unidad_compra !== "kg" ? "s" : "" }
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
                                                <td className="px-4 py-3 text-right font-medium text-gray-900">
                                                    {importe.toLocaleString(
                                                        "es-MX",
                                                        {
                                                            style: "currency",
                                                            currency: "MXN",
                                                        }
                                                    )}
                                                </td>
                                            </tr>
                                        )
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
                <div className="border-t border-gray-100 px-5 py-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm text-gray-500">
                                Costo estimado
                            </p>
                            <p className="text-xl font-bold text-gray-900">
                                {costoEstimado.toLocaleString("es-MX", {
                                    style: "currency",
                                    currency: "MXN"
                                })}
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={onConfirm}
                                className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 cursor-pointer"
                            >
                                Generar lista
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )   
}