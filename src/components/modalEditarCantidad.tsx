import { useState, useEffect, useRef } from "react";
import { X } from "lucide-react";

type Props = {
    open: boolean;
    cantidadActual: number;
    onClose: () => void;
    onSave: (cantidad: number) => Promise<void>;
};

export default function ModalEditarCantidad({open, cantidadActual, onClose, onSave,}: Props) {
    const[cantidad, setCantidad] = useState(cantidadActual);
    const inputRef = useRef<HTMLInputElement>(null)
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (open) {
            setCantidad(cantidadActual);
            setTimeout(() => {
                inputRef.current?.focus();
                inputRef.current?.select();
            }, 50);
        }
    }, [cantidadActual, open])

    if (!open) return null;

    const guardar = async () => {
        if (cantidad <= 0) return;
        setLoading(true);
        try {
            await onSave(cantidad);
            onClose();
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4">
            <div className="bg-white rounded-3xl w-full max-w-md">
                <div className="p-5 border-b flex justify-between">
                    <h2 className="font-bold text-xl">
                        Editar cantidad
                    </h2>
                    <button 
                        className="cursor-pointer text-gray-700 hover:text-black"
                        onClick={onClose}>
                        <X />
                    </button>
                </div>
                <div className="p-5 space-y-4">
                    <input 
                        ref={inputRef}
                        type="number" 
                        min={1}
                        value={cantidad}
                        onChange={(e) => 
                            setCantidad(Number(e.target.value))
                        }
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                void guardar();
                            }
                        }}
                        className="w-full border rounded-2xl p-3"
                    />
                    <button
                        onClick={guardar}
                        disabled={loading || cantidad <= 0}
                        className="w-full bg-blue-600 text-white py-3 rounded-2xl hover:bg-blue-700 cursor-pointer"
                    >
                        Guardar
                    </button>
                </div>
            </div>
        </div>
    );

}