
import { AlertTriangle, ArrowRightLeft, X } from "lucide-react";
import type { Producto } from "../types";
import { useModalEscape } from "../hooks/useModalEscape";

type Props = {
    open: boolean;
    unidadAnterior: Producto["unidad_stock"];
    unidadNueva: Producto["unidad_stock"];
    stockActual: number;
    onConvertir: () => void;
    onCambiarSinConvertir: () => void;
    onClose: () => void;
};

const nombresUnidad: Record<Producto["unidad_stock"], string> = {
    pieza: "Piezas",
    rollo: "Rollos",
    kg: "Kilogramos",
    caja: "Cajas",
    bulto: "Bultos",
};

export default function ModalDecisionConversion({ open, unidadAnterior, unidadNueva, stockActual, onConvertir, onCambiarSinConvertir, onClose, }: Props) {
    useModalEscape(open, onClose)

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-70 flex items-center justify-center bg-black/60 p-4"
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="titulo-decision-conversion"
                className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                            <ArrowRightLeft size={21} />
                        </div>

                        <h2
                            id="titulo-decision-conversion"
                            className="text-lg font-bold text-gray-900"
                        >
                            Cambio de unidad
                        </h2>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
                        aria-label="Cerrar"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="space-y-4 p-5">
                    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                        <p className="text-sm text-gray-500">
                            Existencia actual
                        </p>

                        <p className="mt-1 text-2xl font-bold text-gray-900">
                            {stockActual.toLocaleString("es-MX")}{" "}
                            {nombresUnidad[unidadAnterior].toLowerCase()}
                        </p>

                        <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
                            <span>{nombresUnidad[unidadAnterior]}</span>
                            <ArrowRightLeft size={15} />
                            <span>{nombresUnidad[unidadNueva]}</span>
                        </div>
                    </div>

                    <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                        <AlertTriangle
                            size={20}
                            className="mt-0.5 shrink-0 text-amber-700"
                        />

                        <p className="text-sm leading-5 text-amber-900">
                            Si cambias la unidad sin convertir, la cantidad
                            numérica se conservará, pero se interpretará con
                            la nueva unidad. Asegúrate de que eso sea lo que
                            necesitas.
                        </p>
                    </div>

                    <div className="space-y-2 pt-1">
                        <button
                            type="button"
                            onClick={onConvertir}
                            className="cursor-pointer flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700"
                        >
                            <ArrowRightLeft size={18} />
                            Convertir inventario
                        </button>

                        <button
                            type="button"
                            onClick={onCambiarSinConvertir}
                            className="cursor-pointer w-full rounded-xl border border-gray-300 px-4 py-3 font-semibold text-gray-700 transition hover:bg-gray-50"
                        >
                            Cambiar sin convertir
                        </button>

                        <button
                            type="button"
                            onClick={onClose}
                            className="cursor-pointer w-full rounded-xl px-4 py-2 text-sm text-gray-500 transition hover:bg-gray-100"
                        >
                            Cancelar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
