import { useState } from "react";
import { supabase } from "../lib/supabase";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import type { ProductoBase } from "../types";
import { useModalEscape } from "../hooks/useModalEscape";
import { useModalScroll } from "../hooks/useModalScroll";

interface Props {
    onClose: () => void;
    onCreated: (producto: ProductoBase) => void; 
}

export default function ModalNuevoProductoBase({ onClose, onCreated, }: Props) {
    const [nombre, setNombre] = useState("");
    const [guardando, setGuardando] = useState(false);
    const cerrarSiEsPosible = () => {
        if (!guardando) {
            onClose();
        }
    };

    useModalEscape(true, onClose, guardando);

    const guardar = async () => {
        if (!nombre.trim()) {
            toast.error("Escriba un nombre");
            return;
        }
        setGuardando(true);

        const { data, error } = await supabase
            .from("productos_base")
            .insert({
                nombre
            })
            .select()
            .single();
        setGuardando(false);
        if (!error && data) {
            toast.success("Producto base creado")
            onCreated(data);
        }
    };

    useModalScroll(true);

    return (
        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4">
            <div className="bg-white rounded-3xl p-6 w-full max-w-md overflow-hidden">
                <div className="flex justify-between p-0">
                    <h2 className="text-2xl font-bold mb-5">
                        Nuevo producto base
                    </h2>
                    <div className="text-gray-600 hover:text-gray-800 cursor-pointer" onClick={cerrarSiEsPosible}>
                        <X size={28}/>
                    </div>
                                      
                </div>
                <label className="block text-sm text-gray-500 mb-2">
                    Nombre
                </label>
                <input
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    className="w-full border rounded-xl p-3"
                    placeholder="producto base"
                />
                <div className="flex justify-end gap-3 mt-6">
                    <button
                        onClick={onClose}
                        disabled={guardando}
                        className="px-5 py-2 rounded-xl border cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button
                        disabled={guardando}
                        onClick={guardar}
                        className="bg-green-600 text-white px-5 py-2 rounded-xl cursor-pointer"
                    >
                        {guardando
                            ? "Guardando..."
                            : "Guardar"
                        }
                    </button>
                </div>
            </div>
        </div>
    );
}