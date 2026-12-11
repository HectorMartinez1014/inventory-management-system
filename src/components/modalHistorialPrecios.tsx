import { CalendarDays, X } from "lucide-react";
import type { PrecioProveedor } from "../types";
import { useModalEscape } from "../hooks/useModalEscape";
import { useModalScroll } from "../hooks/useModalScroll";

type Props = {
    open: boolean;
    onClose: () => void;
    productoNombre: string;
    precios: PrecioProveedor[];
}

export default function ModalHistorialPrecios({open, onClose, productoNombre, precios}:Props) {

    useModalEscape(open, onClose);
    useModalScroll(open);

    if (!open) return null;

    return(
        <div
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/40 p-4"
        >
            <div className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
                <div className="flex items-start justify-between border-b border-gray-100 p-5">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-900 text-white">
                            <CalendarDays size={19}/>
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-gray-900">
                                Historial de precios
                            </h2>
                            <p className="mt-0.5 text-sm text-gray-500">
                                {productoNombre}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 cursor-pointer h-9 w-9 flex items-center justify-center"
                    >
                        <X size={20}/>
                    </button>
                </div>
                <div className="overflow-y-auto p-5">
                    {precios.length === 0 ? (
                        <p className="py-6 text-center text-sm text-gray-500">
                            No hay historial de precios
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {precios.map((precio, index) => (
                                <div
                                    key={precio.id}
                                    className={`flex items-center justify-between rounded-xl border p-4 ${
                                        index === 0
                                            ? "border-gray-200 bg-gray-50"
                                            : "border-gray-100 bg-white"
                                    }`}
                                >
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">
                                            {new Date(
                                                precio.created_at
                                            ).toLocaleDateString("es-MX", {
                                                day: "2-digit",
                                                month: "short",
                                                year: "numeric",
                                            })}
                                        </p>
                                        {index === 0 && (
                                            <span className="mt-1 inline-block text-xs font-medium text-gray-500">
                                                Precio actual
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-base font-semibold text-gray-900">
                                        ${Number(precio.precio).toFixed(2)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}