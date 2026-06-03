import { X, UserPlus, Eye, EyeOff } from "lucide-react";
import type { Sucursal } from "../types";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import toast from "react-hot-toast";

type Props = {
    open: boolean;
    onClose: () => void;
    onUsuarioCreado: () => Promise<void>
}

export default function ModalNuevoUsuario({open, onClose, onUsuarioCreado}: Props) {
    const [sucursales, setSucursales] = useState<Sucursal[]>([]);
    const [loadingSucursales, setLoadingSucursales] = useState(false);
    const [sucursalId, setSucursalId] = useState("");
    const [nombre, setNombre] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [rol, setRol] = useState("");
    const [loading, setLoading] = useState(false);
    const [mostrarPassword, setMostrarPassword] = useState(false);



    const obtenerSucursales = async () => {
        setLoadingSucursales(true);
        const {data, error} = await supabase
            .from("sucursales")
            .select("id, nombre")
            .order("nombre")
        if (error) {
            console.log(error)
        } else if (data) {
            setSucursales(data);
        }
        setLoadingSucursales(false);
    }

    const crearUsuario = async () => {
        if (!nombre.trim()) {
            toast.error("Ingresa el nombre");
            return;
        }
        if (!email.trim()) {
            toast.error("Ingresa el correo");
            return;
        }
        if (!password.trim()) {
            toast.error("Ingresa la contraseña");
            return;
        }
        if (!rol) {
            toast.error("Selecciona un rol");
            return;
        }
        if (!sucursalId) {
            toast.error("Selecciona una sucursal");
            return;
        }
        try {
            setLoading(true)
            const payload = {
                nombre,
                email,
                password,
                rol,
                sucursal_id: sucursalId
            };

            const { data, error } = await supabase.functions.invoke("crear-usuario",
                {
                    body: payload
                }
            );
            if (error) {
                toast.error(data?.error || "Error al crear el usuario");
                console.error(error);
                return;
            }
            toast.success("Usuario creado correctamente");
            await onUsuarioCreado();
            setNombre("");
            setEmail("");
            setPassword("");
            setRol("");
            setSucursalId("");
            onClose();
        } catch (error) {
            console.error(error)
            toast.error("Ocurrió un error inesperado");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!open) return;

        const cargarSucursales = async () => {
            await obtenerSucursales();
        };
        void cargarSucursales();
    }, [open])

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white w-full max-w-2xl rounded-4xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center">
                            <UserPlus size={28}/>
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-gray-800">
                                Nuevo Usuario
                            </h2>
                            <p className="text-gray-500 text-sm mt-1">
                                Crea un nuevo usuario para el sistema
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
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
                        <div>
                            <label className="block text-sm font-medium text-gray-600 mb-2">
                                Correo
                            </label>
                            <input 
                                type="email" 
                                placeholder="correo@gmail.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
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
                                onChange={(e) => setSucursalId(e.target.value)}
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
                    <div>
                        <label className="block text-sm font-medium text-gray-600 mb-2">Contraseña</label>
                        <div className="relative">
                            <input
                                type={mostrarPassword ? "text" : "password"}
                                placeholder="********"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full rounded-2xl border border-gray-300 px-4 py-3 outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition"
                            />
                            <button
                                type="button"
                                onClick={() => setMostrarPassword(!mostrarPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover: hover:text-gray-700 cursor-pointer"
                            >
                                {mostrarPassword ? (
                                    <EyeOff size={20} />
                                ) : (
                                    <Eye size={20} />
                                )}
                            </button>
                        </div>
                    </div>
                </div>
                <div className="p-6 border-t border-gray-100 flex justify-end gap-4">
                    <button
                        onClick={() => {
                            if (!loading) onClose();
                        }}
                        className="px-5 py-3 rounded-2xl border border-gray-300 hover:bg-gray-100 font-medium transition cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={crearUsuario}
                        disabled={loading}
                        className={`
                            px-6 py-3 rounded-2xl text-white font-semibold shadow-lg transition
                            ${loading
                                ? "bg-blue-400 cursor-not-allowed"
                                : "bg-blue-600 hover:bg-blue-700 cursor-pointer"
                            }
                        `}
                    >
                        {loading
                            ? "Creando..."
                            : "Crear Usuario"}
                    </button>
                </div>
            </div>
        </div>
    )
}