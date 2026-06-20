import { Trash2 } from "lucide-react";
import { useEffect } from "react";

type Props = {
    open: boolean;
    onClose: () => void;
    nombre: string;
    onConfirm: () => Promise<void>;
}

export default function ModalConfirmarEliminar({open, onClose, onConfirm, nombre,}: Props) {
    useEffect(() => {
        if (!open) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Enter") {
                void onConfirm();
            }
            if (e.key === "Escape") {
                onClose();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [open, onConfirm, onClose]);

    if (!open) return null;
    
    return(
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6">
                <div className="flex justify-center mb-4">
                    <div className="bg-red-100 p-4 rounded-full">
                        <Trash2 className="text-red-600"/>
                    </div>
                </div>
                <h2 className="text-center text-xl font-bold">
                    Eliminar Producto
                </h2>
                <p className="text-center text-gray-500 mt-3">
                    ¿Eliminar
                    <strong> {nombre} </strong>
                    de la lista?
                </p>
                <div className="flex gap-3 mt-6">
                    <button
                        onClick={onClose}
                        className="flex-1 bg-gray-100 py-3 rounded-2xl hover:bg-gray-200 cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button 
                        className="flex-1 bg-red-600 text-white py-3 rounded-2xl cursor-pointer hover:bg-red-700"
                        onClick={onConfirm}
                        >
                        Eliminar
                    </button>
                </div>
            </div>
        </div>
    );
}