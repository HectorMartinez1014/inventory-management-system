import { X, KeyRound, Eye, EyeOff, Dices } from "lucide-react";
import { useState } from "react";
import { supabase } from "../lib/supabase";
import toast from "react-hot-toast";
import type { Usuario } from "../types";
import { useModalEscape } from "../hooks/useModalEscape";
import { useModalScroll } from "../hooks/useModalScroll";

type Props = {
    open: boolean;
    onClose: () => void;
    usuario: Usuario | null;
};

export default function ModalResetPassword({ open, onClose, usuario }: Props) {
    const [password, setPassword] = useState("");
    const [confirmarPassword, setConfirmarPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [mostrarPassword, setMostrarPassword] = useState(false);

    const cerrarModal = () => {
        if (loading) return;

        setPassword("");
        setConfirmarPassword("");
        onClose();
    };

        const resetearPassword = async () => {
            if (!usuario) {
                toast.error("Usuario inválido");
                return;
            }
            if (!password.trim()) {
                toast.error("Ingresa contraseña");
                return;
            }
            if (password.length < 8 || password.length > 72) {
                toast.error("La contraseña debe tener entre 8 y 72 caracteres");
                return;
            }

            if (password !== confirmarPassword) {
                toast.error("Las contraseñas no coinciden");
                return;
            }

            try {
                setLoading(true);
                const { data, error } = await supabase.functions.invoke("resetear-password-usuario", { body: { userId: usuario.id, password } });
                if (error) {
                    toast.error(data?.error || "Error al resetear contraseña");
                    console.error(error);
                    return;
                }
                toast.success("Contraseña actualizada");
                cerrarModal();
            } catch (error) {
                console.error(error);
                toast.error("Ocurrió un error inesperado");
            } finally {
                setLoading(false)
            }
        };

    const generarPassword = () => {
        const caracteres =
            "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%";
        let password = "";

        for (let i = 0; i < 12; i++) {
            password += caracteres.charAt(
                Math.floor(Math.random() * caracteres.length)
            );
        }
        setPassword(password);
    }

    useModalScroll(open);

    useModalEscape(open, cerrarModal, loading)

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white w-full max-w-lg rounded-4xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <div className="flex items-center gap-4">
                        <div className="shrink-0 w-14 h-14 rounded-2xl bg-yellow-100 text-yellow-700 flex items-center justify-center">
                            <KeyRound size={28}/>
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-800">
                                Resetear contraseña
                            </h2>
                            <p className="mt-1">
                                {usuario?.nombre}
                            </p>
                        </div>
                    </div>
                    <button 
                        disabled={loading}
                        onClick={cerrarModal}
                        className="w-11 h-11 rounded-2xl hover:bg-gray-100 flex items-center justify-center transition cursor-pointer"
                    >
                        <X size={22}/>
                    </button>
                </div>
                <div className="p-6 space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-gray-600 mb-2">Nueva contraseña</label>
                        <div className="relative">
                            <input 
                                type={mostrarPassword ? "text" : "password"}
                                placeholder="********"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full rounded-2xl border border-gray-300 px-4 py-3 outline-none focus:ring-4 focus:ring-yellow-100 focus:border-amber-500 transition"
                            />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={generarPassword}
                                    className="text-gray-500 hover:text-blue-600 transition cursor-pointer"
                                    title="Generar contraseña"
                                >
                                    <Dices size={20}/>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setMostrarPassword(!mostrarPassword)}
                                    className="text-gray-500 hover: hover:text-gray-700 cursor-pointer"
                                >
                                    {mostrarPassword ? (
                                        <EyeOff size={20} />
                                    ) : (
                                        <Eye size={20} />
                                    )}
                                </button>
                            </div>
                        </div>
                        <div className="pt-5">
                            <label className="block text-sm font-medium text-gray-600 mb-2">Confirmar contraseña</label>
                            <input 
                                type={mostrarPassword ? "text" : "password"}
                                placeholder="********"
                                value={confirmarPassword}
                                onChange={(e) => setConfirmarPassword(e.target.value)} 
                                className="w-full rounded-2xl border border-gray-300 px-4 py-3 outline-none focus:ring-4 focus:ring-yellow-100 focus:border-yellow-500 transition"

                            />
                            {
                                confirmarPassword && (
                                    <p
                                        className={`text-sm mt-2 ${
                                            password === confirmarPassword
                                                ? "text-green-600"
                                                : "text-red-600"
                                        }`}
                                    >
                                        {
                                            password === confirmarPassword
                                                ? "Las contraseñas coinciden"
                                                : "Las contraseñas no coinciden"
                                        }

                                    </p>
                                )
                            }
                        </div>
                    </div>
                    <div className="rounded-2xl bg-yellow-50 border border-yellow-200  p-4"> 
                        <p className="text-sm text-yellow-800">
                            Está acción cambiara la contraseña del usuario inmediatamente
                        </p>
                    </div>
                </div>
                <div className="p-6 border-t border-gray-100 flex justify-end gap-4">
                    <button 
                        onClick={cerrarModal}
                        className="px-5 py-3 rounded-2xl border border-gray-300 hover:bg-gray-100 font-medium transition cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={resetearPassword}
                        disabled={
                                loading ||
                            !password ||
                            !confirmarPassword ||
                            password !== confirmarPassword
                            }
                        className={`
                            px-6 py-3 rounded-2xl text-white font-semibold shadow-lg transition
                            ${
                                loading
                                    ? "bg-yellow-400 cursor-not-allowed"
                                    : "bg-yellow-600 hover:bg-yellow-700 cursor-pointer"
                            }
                        `}
                    >
                        {loading ? (
                            <span className="flex items-center gap-2 justify-center">
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>
                                Actualizando...
                            </span>
                        ) : (
                            "Actualizar contraseña"
                        )}
                        
                    </button>
                </div>
            </div>
        </div>
    )
}