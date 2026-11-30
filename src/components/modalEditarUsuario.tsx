import { X, UserPen } from "lucide-react";
import type { Sucursal, Usuario } from "../types";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import toast from "react-hot-toast";

type Props = {
    open: boolean;
    onClose: () => void;
    usuario: Usuario | null;
    onUsuarioActualizado: () => Promise<void>
}

export default function ModalEditarUsuario({open, onClose, onUsuarioActualizado, usuario}: Props) {
    const [sucursales, setSucursales] = useState<Sucursal[]>([]);
    const [loadingSucursales, setLoadingSucursales] = useState(false);
    const [sucursalId, setSucursalId] = useState<number | "">("");
    const [nombre, setNombre] = useState("");
    const [rol, setRol] = useState("");
    const [loading, setLoading] = useState(false);
    const cerrarModal = () => {
        setNombre("");
        setRol("");
        setSucursalId("");
        onClose();
    }


    const editarUsuario = async () => {
        if (!nombre.trim()) {
            toast.error("Ingresa el nombre");
            return;
        }
        if (!rol) {
            toast.error("Selecciona un rol")
            return;
        }
        if (!sucursalId) {
            toast.error("Selecciona una sucursal")
            return;
        }
        if (!usuario) {
            toast.error("Usuario inválido");
            return;
        }
        try {
            setLoading(true);

            const { error } = await supabase
                .from("usuarios")
                .update({
                    nombre,
                    rol,
                    sucursal_id: sucursalId
                })
                .eq("id", usuario.id);
            if (error) {
                toast.error("Error al actualizar");
                console.log(error)
                return;
            }
            toast.success("Usuario actualizado");
            await onUsuarioActualizado();
            cerrarModal();
        } finally {
            setLoading(false);
        }
    }

    const obtenerSucursales = async () => {
        setLoadingSucursales(true);
        const {data, error} = await supabase
            .from("sucursales")
            .select("id, nombre")
            .order("nombre")
            .neq("id", 1)
        if (error) {
            console.log(error)
        } else if (data) {
            setSucursales(data);
        }
        setLoadingSucursales(false);
    }


    useEffect(() => {
        if (usuario) {
            setNombre(usuario.nombre);
            setRol(usuario.rol);
           setSucursalId(usuario.sucursal?.id ?? "");
        }
    }, [usuario]);

    useEffect(() => {
        if (!open) return;

        const cargarSucursales = async () => {
            await obtenerSucursales();
        };
        void cargarSucursales();
    }, [open])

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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
            <div className="bg-white w-full max-w-2xl rounded-4xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <div className="flex items-center gap-4">
                        <div className="shrink-0  w-14 h-14 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center">
                            <UserPen size={28}/>
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-800">
                                Editar Usuario
                            </h2>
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
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label className="block text-sm font-medium text-gray-600 mb-2">
                                Nombre
                            </label>
                            <input
                                type="text"
                                placeholder="Nombre Completo"
                                value={nombre}
                                onChange={(e) => setNombre(e.target.value)}
                                className="w-full rounded-2xl border border-gray-300 px-4 py-3 outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label className="block text-sm font-medium text-gray-600 mb-2">
                                Rol
                            </label>
                            <select 
                                value={rol}
                                onChange={(e) => setRol(e.target.value)}
                                className="w-full rounded-2xl border border-gray-300 px-4 py-3 outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition"
                            >
                                <option value="">
                                    Selecciona un Rol
                                </option>
                                <option value="admin">
                                    Administrador
                                </option>
                                <option value="bodega">
                                    Bodega
                                </option>
                                <option value="tienda">
                                    Tienda
                                </option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-600 mb-2">
                                Sucursal
                            </label>
                            <select 
                                className="w-full rounded-2xl border border-gray-300 px-4 py-3 outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition"
                                value={sucursalId}
                                onChange={(e) => setSucursalId(e.target.value === "" ? "" : Number(e.target.value))}
                                disabled={loadingSucursales}    
                            >
                                <option value="">
                                    {loadingSucursales
                                        ? "Cargando..."
                                        : "Selecciona una sucursal"
                                    }
                                </option>
                                {sucursales.map((sucursal) => (
                                    <option 
                                        key={sucursal.id}
                                        value={sucursal.id}
                                    >
                                        {sucursal.nombre}
                                    </option>
                                ))}
                            </select>
                        </div>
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
                        onClick={editarUsuario}
                        disabled={loading}
                        className={`
                            px-6 py-3 rounded-2xl text-white font-semibold shadow-lg transition
                            ${loading
                                ? "bg-blue-400 cursor-not-allowed"
                                : "bg-blue-600 hover:bg-blue-700 cursor-pointer"
                            }
                        `}
                    >
                        {loading ? (
                            <span className="flex items-center gap-2 justify-center">
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>
                                Guardando...
                            </span>
                        ) : (
                            "Guardar cambios"
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}