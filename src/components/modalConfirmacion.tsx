import { AlertTriangle, X } from "lucide-react";

type Props = {
    open: boolean;
    titulo: string;
    mensaje: string;
    textoConfirmar?: string;
    cargando?: boolean;
    onClose: () => void;
    onConfirm: () => void; 
}

export default function ModalConfirmar({open, titulo, mensaje, textoConfirmar, cargando, onClose, onConfirm}:Props) {
    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={(e) => {
                if (e.target === e.currentTarget && !cargando) {
                    onClose();
                }
            }}
        >
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                        <AlertTriangle size={20}/>
                    </div>
                    <div className="min-w-0">
                        <h2 className="text-lg font-semibold text-gray-900">
                            {titulo}
                        </h2>
                        <p className="mt-1 text-sm leading-5 text-gray-500">
                            {mensaje}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={cargando}
                        className="ml-auto shrink-0 rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                        <X size={18}/>
                    </button>
                </div>
                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={cargando}
                        className="rounded-xl bg-gray-100 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={cargando}
                        className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                        {cargando ? "Procesando..." : textoConfirmar}
                    </button>
                </div>
            </div>
        </div>
    );
}