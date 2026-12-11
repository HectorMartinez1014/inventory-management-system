import toast from "react-hot-toast";
import { X, Truck } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { Proveedor } from "../types";
import { useState, useEffect } from "react";
import { useModalEscape } from "../hooks/useModalEscape";
import { useModalScroll } from "../hooks/useModalScroll";

type Props = {
    abierto: boolean;
    onClose: () => void;
    onSave: () => void;
    proveedor?: Proveedor | null;
}

export default function ModalProveedor({abierto, onClose, onSave, proveedor}:Props) {

    const [nombre, setNombre] = useState("");
    const [telefono, setTelefono] = useState("");
    const [email, setEmail] = useState("");
    const [guardando, setGuardando] = useState(false);
    const cerrarSiEsPosible = () => {
        if (!guardando) {
            onClose();
        }
    };

    const editando = !!proveedor;

    useEffect(() => {
        if(!abierto) return;
        setNombre(proveedor?.nombre ?? "");
        setTelefono(proveedor?.telefono ?? "");
        setEmail(proveedor?.email ?? "");
    }, [abierto, proveedor]);

    const guardar = async () => {
        if (!nombre.trim()) {
            toast.error("El nombre del proveedor es obligatorio");
            return;
        }
        setGuardando(true);
        const datos = {
            nombre: nombre.trim(),
            telefono: telefono.trim() || null,
            email: email.trim() || null,
        };
        if (editando && proveedor) {
            const {error} = await supabase
                .from("proveedores")
                .update(datos)
                .eq("id", proveedor.id);
            if (error) {
                console.error(error);
                toast.error("No fue posible actualizar el proveedor");
                setGuardando(false);
                return;
            }
            toast.success("Proveedor actualizado");
        } else {
            const { error } = await supabase
                .from("proveedores")
                .insert(datos);
            if (error) {
                console.error(error);
                toast.error("No fue posible crear el proveedor");
                setGuardando(false);
                return;
            }
            toast.success("Proveedor creado");
        }
        setGuardando(false);
        onSave();
        onClose();
    };

    useModalEscape(abierto, onClose, guardando);
    useModalScroll(abierto)

    if (!abierto) return null;

    return(
        <div 
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-900 text-white">
                            <Truck size={20}/>
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-gray-900">
                                {editando
                                    ? "Editar proveedor"
                                    : "Nuevo proveedor"
                                }
                            </h2>
                            <p className="text-sm text-gray-500">
                                {editando
                                    ? "Actualiza los datos del proveedor."
                                    : "Agrega un nuevo proveedor."
                                }
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={cerrarSiEsPosible}
                        className="rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
                    >
                        <X size={20}/>
                    </button>
                </div>
                <div className="mt-6 space-y-4">
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700">
                            Nombre *
                        </label>
                        <input 
                            type="text" 
                            value={nombre}
                            onChange={(e) => setNombre(e.target.value)}
                            placeholder="Distribuidor"
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:bg-white focus:ring-2 focus:ring-gray-100"
                        />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700">Teléfono</label>
                        <input 
                            type="tel" 
                            value={telefono}
                            onChange={(e) => setTelefono(e.target.value)}
                            placeholder="Teléfono"
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:bg-white focus:ring-2 focus:ring-gray-100"
                        />
                    </div>
                    <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700">Email</label>
                        <input 
                            type="email" 
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="proveedor@ejemplo.com"
                            className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:bg-white focus:ring-2 focus:ring-gray-100"
                        />
                    </div>
                </div>
                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={guardando}
                        className="rounded-xl bg-gray-100 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={() => void guardar()}
                        disabled={guardando}
                        className="rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                        {guardando
                            ? "Guardando..."
                            : editando
                            ? "Guardar cambios"
                            : "Crear proveedor"
                        }
                    </button>
                </div>
            </div>
        </div>
    );
}