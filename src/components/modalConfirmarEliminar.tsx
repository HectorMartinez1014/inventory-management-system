
import { Trash2, Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

type Props = {
    open: boolean;
    onClose: () => void;
    nombre: string;
    onConfirm: () => Promise<void>;
};

export default function ModalConfirmarEliminar({
    open,
    onClose,
    onConfirm,
    nombre,
}: Props) {
    const [loading, setLoading] = useState(false);

    const handleConfirm = useCallback(async () => {
        if (loading) return;

        setLoading(true);

        try {
            await onConfirm();
        } catch (error) {
            console.error("Error al procesar eliminación:", error);
        } finally {
            setLoading(false);
        }
    }, [loading, onConfirm]);

    useEffect(() => {
        if (!open) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Enter") {
                e.preventDefault();
                void handleConfirm();
            }

            if (e.key === "Escape" && !loading) {
                onClose();
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [open, loading, handleConfirm, onClose]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">

                <div className="flex justify-center mb-4">
                    <div className="bg-red-50 border border-red-100 p-4 rounded-2xl">
                        <Trash2 size={25} className="text-red-600" />
                    </div>
                </div>

                <h2 className="text-center text-xl font-bold text-slate-800">
                    Eliminar producto
                </h2>

                <p className="text-center text-sm text-slate-500 mt-3">
                    ¿Estás seguro de eliminar
                    <strong className="text-slate-700"> {nombre} </strong>
                    de la lista?
                </p>

                <div className="flex gap-3 mt-6">
                    <button
                        onClick={onClose}
                        disabled={loading}
                        className="flex-1 bg-slate-100 text-slate-700 py-3 rounded-xl hover:bg-slate-200 font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                        Cancelar
                    </button>

                    <button
                        onClick={() => void handleConfirm()}
                        disabled={loading}
                        className="flex-1 flex items-center justify-center gap-2 bg-red-600 text-white py-3 rounded-xl hover:bg-red-700 font-semibold text-sm transition-colors disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {loading ? (
                            <>
                                <Loader2 size={17} className="animate-spin" />
                                Procesando...
                            </>
                        ) : (
                            <>
                                <Trash2 size={16} />
                                Confirmar
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
