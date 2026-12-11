
import { ArrowRight, Package, X } from "lucide-react";
import type { ProductoPresentacion } from "../types";
import type { ProductoSurtido } from "../types/productoSurtido";
import { useModalEscape } from "../hooks/useModalEscape";
import { useModalScroll } from "../hooks/useModalScroll";

type Props = {
    abierto: boolean;
    productoActual: ProductoSurtido | null;
    opciones: ProductoPresentacion[];
    onClose: () => void;
    onSeleccionar: (producto: ProductoPresentacion) => void;
};

export default function ModalSeleccionPresentacion({
    abierto,
    productoActual,
    opciones,
    onClose,
    onSeleccionar
}: Props) {

    useModalEscape(abierto, onClose);
    useModalScroll(abierto);

    if (!abierto || !productoActual) return null;

    return (
        <div
            className="fixed inset-0 bg-slate-950/50 flex justify-center items-center z-100 p-4"
        >
            <div
                className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden"
            >
                <div className="px-6 pt-6 pb-5 border-b border-slate-100">
                    <div className="flex justify-between items-start gap-4">
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                                <div className="p-2 bg-blue-50 rounded-xl text-blue-600">
                                    <Package size={20} />
                                </div>
                                <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                                    Presentaciones
                                </span>
                            </div>

                            <h2 className="text-xl font-bold text-slate-800">
                                Seleccionar presentación
                            </h2>

                            <p className="text-sm text-slate-500 mt-1">
                                Elige la presentación que deseas utilizar.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            className="cursor-pointer shrink-0 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                            aria-label="Cerrar modal"
                        >
                            <X size={21} />
                        </button>
                    </div>

                    <div className="mt-5 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3">
                        <p className="text-xs font-medium text-slate-500 mb-1">
                            Producto
                        </p>
                        <p className="font-semibold text-slate-800 leading-snug">
                            {productoActual.nombre}
                        </p>
                    </div>
                </div>

                <div className="p-5">
                    <div className="flex items-center justify-between mb-3 px-1">
                        <p className="text-sm font-semibold text-slate-700">
                            Presentaciones disponibles
                        </p>
                        <span className="text-xs font-medium text-slate-400">
                            {opciones.length} {opciones.length === 1 ? "opción" : "opciones"}
                        </span>
                    </div>

                    <div className="space-y-2.5 max-h-112.5 overflow-y-auto pr-1">
                        {opciones.map((p) => (
                            <button
                                key={p.id}
                                type="button"
                                onClick={() => onSeleccionar(p)}
                                className="group cursor-pointer w-full flex items-center justify-between gap-3 border border-slate-200 rounded-2xl px-4 py-3.5 text-left hover:border-blue-300 hover:bg-blue-50/60 hover:shadow-sm transition-all duration-200"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="shrink-0 w-10 h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
                                        <Package size={19} />
                                    </div>

                                    <div className="min-w-0">
                                        <p className="font-semibold text-slate-800 group-hover:text-blue-700 transition-colors">
                                            {p.nombre}
                                        </p>
                                        <p className="text-xs text-slate-400 mt-1 truncate">
                                            Código: {p.codigo_barras || "Sin código"}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    <div className="text-right">
                                        <span className="block text-xs text-slate-400 mb-1">
                                            Disponible
                                        </span>
                                        <span className="inline-flex items-center rounded-lg bg-blue-50 text-blue-700 px-2.5 py-1 font-bold text-sm group-hover:bg-blue-100 transition-colors">
                                            {p.disponible} {p.unidad_stock}{p.disponible != 0 && (p.unidad_stock !== "kg") ? "s" : ""}
                                        </span>
                                    </div>

                                    <ArrowRight
                                        size={18}
                                        className="text-slate-300 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all"
                                    />
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 font-medium text-sm hover:bg-slate-100 hover:text-slate-800 transition"
                    >
                        Cancelar
                    </button>
                </div>
            </div>
        </div>
    );
}
