import { X, Mail } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import toast from "react-hot-toast";
import type { Usuario } from "../types";

type Props = {
    open: boolean;
    onClose: () => void;
    usuario: Usuario | null;
    onActualizarCorreo: () => Promise<void>
};

export default function ModalCambiarCorreo({ open, onClose, usuario, onActualizarCorreo }: Props) {
    const [correo, setCorreo] = useState("");
    const [confirmarCorreo, setConfirmarCorreo] = useState("");
    const [loading, setLoading] = useState(false);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const cerrarModal = () => {
        setCorreo("");
        setConfirmarCorreo("");
        onClose();
    };

    const resetearCorreo = async () => {
        if (!usuario) {
            toast.error("Usuario inválido");
            return;
        }
        if (!correo.trim()) {
            toast.error("Ingresa el correo");
            return;
        }
        if (!emailRegex.test(correo)) {
            toast.error("Ingresa un correo válido");
            return;
        }
        if (correo !== confirmarCorreo) {
            toast.error("Los correos no coinciden");
            return;
        }

        if (correo === usuario.email) {
            toast.error("El nuevo correo debe ser diferente al actual");
            return;
        }

        try {
            setLoading(true);
            const { data, error } = await supabase.functions.invoke("resetear-correo-usuario", { body: { userId: usuario.id, correo } });
            if (error) {
                toast.error(data?.error || "Error al cambiar correo");
                console.error(error);
                return;
            }
            toast.success("Correo actualizado");
            await onActualizarCorreo();
            cerrarModal();
        } catch (error) {
            console.error(error);
            toast.error("Ocurrió un error inesperado");
        } finally {
            setLoading(false)
        }
    };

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

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={cerrarModal}>
            <div className="bg-white w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-4xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <div className="flex items-center gap-4">
                        <div className="shrink-0  w-14 h-14 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center">
                            <Mail size={28}/>
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-800">
                                Cambiar correo electrónico
                            </h2>
                            <p className="mt-1">
                                {usuario?.nombre}
                            </p>
                        </div>
                    </div>
                    <button 
                        onClick={cerrarModal}
                        className="w-11 h-11 rounded-2xl hover:bg-gray-100 flex items-center justify-center transition cursor-pointer"
                    >
                        <X size={22}/>
                    </button>
                </div>
                <div className="p-6 space-y-5">
                    <label className="block text-sm font-medium text-gray-600 mb-2">Correo actual</label>
                    <div className="rounded-2xl bg-gray-100 border border-gray-200 px-4 py-3 text-gray-700">
                        {usuario?.email} 
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-600 mb-2">Nuevo correo</label>
                        <div className="relative">
                            <input 
                                type="email"
                                placeholder="nuevo@correo.com"
                                value={correo}
                                onChange={(e) => setCorreo(e.target.value)} 
                                className="w-full rounded-2xl border border-gray-300 px-4 py-3 outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition"

                            />
                        </div>
                        <div className="pt-5">
                            <label className="block text-sm font-medium text-gray-600 mb-2">Confirmar correo</label>
                            <input 
                                type="email"
                                placeholder="nuevo@correo.com"
                                value={confirmarCorreo}
                                onChange={(e) => setConfirmarCorreo(e.target.value)} 
                                className="w-full rounded-2xl border border-gray-300 px-4 py-3 outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition"

                            />
                            {
                                confirmarCorreo && (
                                    <p
                                        className={`text-sm mt-2 ${
                                            correo === confirmarCorreo
                                                ? "text-green-600"
                                                : "text-red-600"
                                        }`}
                                    >
                                        {
                                            correo === confirmarCorreo
                                                ? "Los correos coinciden"
                                                : "Los correos no coinciden"
                                        }

                                    </p>
                                )
                            }
                        </div>
                    </div>
                    <div className="rounded-2xl bg-blue-50 border border-blue-200  p-4"> 
                        <p className="text-sm text-blue-800">
                            El correo de acceso será actualizado inmediatamente. El usuario deberá iniciar sesión utilizando el nuevo correo electrónico.
                        </p>
                    </div>
                </div>
                <div className="p-6 border-t border-gray-100 flex justify-end gap-4">
                    <button 
                        onClick={() => {
                            if (!loading) cerrarModal();
                        }}
                        className="px-5 py-3 rounded-2xl border border-gray-300 hover:bg-gray-100 font-medium transition cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={resetearCorreo}
                        disabled={
                            loading ||
                            !correo ||
                            !confirmarCorreo ||
                            correo !== confirmarCorreo ||
                            !emailRegex.test(correo)
                        }
                        className={`
                            px-6 py-3 rounded-2xl text-white font-semibold shadow-lg transition
                            ${
                                loading
                                    ? "bg-blue-400 cursor-not-allowed"
                                    : "bg-blue-600 hover:bg-blue-700 cursor-pointer"
                            }
                        `}
                    >
                        {loading ? (
                            <span className="flex items-center gap-2 justify-center">
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>
                                Actualizando...
                            </span>
                        ) : (
                            "Actualizar correo"
                        )}
                        
                    </button>
                </div>
            </div>
        </div>
    )
}