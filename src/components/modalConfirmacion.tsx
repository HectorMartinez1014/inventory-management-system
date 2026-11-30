
import {
    AlertTriangle,
    CheckCircle2,
    LoaderCircle,
    X,
} from "lucide-react";
import { useEffect } from "react";

type Props = {
    open: boolean;
    titulo: string;
    mensaje: string;
    textoConfirmar?: string;
    cargando?: boolean;
    tipo?: "peligro" | "positivo";
    onClose: () => void;
    onConfirm: () => void;
};

export default function ModalConfirmar({
    open,
    titulo,
    mensaje,
    textoConfirmar = "Confirmar",
    cargando = false,
    tipo = "peligro",
    onClose,
    onConfirm,
}: Props) {

    useEffect(() => {
        if (open) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }

        return () => {
            document.body.style.overflow = "";
        };
    }, [open]);

    if (!open) return null;

    const esPeligro = tipo === "peligro";

    const estilos = esPeligro
        ? {
              icono: "bg-red-50 text-red-600",
              boton: "bg-red-600 hover:bg-red-700 focus-visible:ring-red-500",
              etiqueta: "text-red-700",
          }
        : {
              icono: "bg-emerald-50 text-emerald-600",
              boton: "bg-emerald-600 hover:bg-emerald-700 focus-visible:ring-emerald-500",
              etiqueta: "text-emerald-700",
          };

    const cerrarSiEsPosible = () => {
        if (!cargando) onClose();
    };

    return (
        <div
            className="fixed inset-0 z-90 flex items-center justify-center bg-gray-950/50 p-4"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) {
                    cerrarSiEsPosible();
                }
            }}
            onKeyDown={(e) => {
                if (e.key === "Escape") {
                    cerrarSiEsPosible();
                }
            }}
        >
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="titulo-modal-confirmar"
                aria-describedby="mensaje-modal-confirmar"
                className="w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
            >
                <div className="p-6">
                    <div className="flex items-start gap-4">
                        <div
                            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${estilos.icono}`}
                        >
                            {esPeligro ? (
                                <AlertTriangle size={23} />
                            ) : (
                                <CheckCircle2 size={23} />
                            )}
                        </div>

                        <div className="min-w-0 flex-1 pt-0.5">
                            <p
                                className={`text-xs font-bold uppercase tracking-wider ${estilos.etiqueta}`}
                            >
                                {esPeligro
                                    ? "Confirmación requerida"
                                    : "Confirmar acción"}
                            </p>

                            <h2
                                id="titulo-modal-confirmar"
                                className="mt-1 text-lg font-bold tracking-tight text-gray-900"
                            >
                                {titulo}
                            </h2>

                            <p
                                id="mensaje-modal-confirmar"
                                className="mt-2 text-sm leading-6 text-gray-500"
                            >
                                {mensaje}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={cerrarSiEsPosible}
                            disabled={cargando}
                            aria-label="Cerrar confirmación"
                            className="cursor-pointer shrink-0 rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <X size={19} />
                        </button>
                    </div>
                </div>

                <div className="flex flex-col-reverse gap-3 border-t border-gray-100 bg-gray-50/70 px-6 py-4 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={cerrarSiEsPosible}
                        disabled={cargando}
                        className="cursor-pointer rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={cargando}
                        className={`cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60 ${estilos.boton}`}
                    >
                        {cargando && (
                            <LoaderCircle
                                size={17}
                                className="animate-spin"
                            />
                        )}
                        {cargando ? "Procesando..." : textoConfirmar}
                    </button>
                </div>
            </div>
        </div>
    );
}
