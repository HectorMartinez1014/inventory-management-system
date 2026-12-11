import { X, UserPlus, Eye, EyeOff, Dices, Check} from "lucide-react";
import type { Sucursal } from "../types";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import toast from "react-hot-toast";
import { useModalEscape } from "../hooks/useModalEscape";
import { useModalScroll } from "../hooks/useModalScroll";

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
    const [errorNombre, setErrorNombre] = useState("");
    const [errorEmail, setErrorEmail] = useState("");
    const [emailValido, setEmailValido] = useState(false);

    const close = () => {
        setSucursalId("");
        setNombre("");
        setEmail("");
        setPassword("");
        setRol("");
        setMostrarPassword(false);
        setErrorNombre("");
        setErrorEmail("");
        setEmailValido(false);
        onClose();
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

        if (errorNombre) {
            toast.error(errorNombre);
            return;
        }

        if (errorEmail) {
            toast.error(errorEmail);
            return;
        }

        if (!emailValido) {
            toast.error("Ingresa un correo válido");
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

    const obtenerFortaleza = () => {
        if (password.length < 6)
            return {
                texto: "Débil",
                color: "bg-red-500",
                ancho: "w-1/3"
            };
        if (password.length < 10) 
            return {
                texto: "Media",
                color: "bg-yellow-500",
                ancho: "w-2/3"
            }

        return {
            texto: "Fuerte",
            color: "bg-green-500",
            ancho: "w-full"
        };
    }
    const fortaleza = obtenerFortaleza();

    const esCorreoValido = (correo: string) => {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
    }

    useEffect(() => {
        if (!open) return;

        const cargarSucursales = async () => {
            await obtenerSucursales();
        };
        void cargarSucursales();
    }, [open])

    useEffect(() => {
        if (!nombre) {
            setNombre("");
            return;
        }
        if (nombre.trim().length < 3) {
            setErrorNombre("Mínimo 3 caracteres");
        } else {
            setErrorNombre("");
        }
    }, [nombre])

    useEffect(() => {
        let cancelada = false;

        const verificarCorreo = async (correo: string) => {
            if (!esCorreoValido(correo)) {
                setEmailValido(false);
                setErrorEmail("Correo no válido");
                return;
            }

            try {
                const { data, error } = await supabase
                    .from("usuarios")
                    .select("id")
                    .eq("email", correo)
                    .maybeSingle();

                if (cancelada) return;

                if (error) {
                    setEmailValido(false);
                    setErrorEmail("No se pudo verificar el correo");
                    return;
                }

                if (data) {
                    setEmailValido(false);
                    setErrorEmail("Este correo ya está ocupado");
                } else {
                    setEmailValido(true);
                    setErrorEmail("");
                }
            } catch (error) {
                if (cancelada) return;

                console.error("Error al verificar correo:", error);
                setEmailValido(false);
                setErrorEmail("No se pudo verificar el correo");
            }
        };

        if (!email) {
            setErrorEmail("");
            setEmailValido(false);
            return;
        }

        const timer = setTimeout(() => {
            void verificarCorreo(email);
        }, 500);

        return () => {
            cancelada = true;
            clearTimeout(timer);
        };
    }, [email]);


    useModalScroll(open);

    useModalEscape(open, close, loading)

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <div className="bg-white w-full max-w-2xl rounded-4xl max-h-[90vh] shadow-2xl overflow-y-auto">
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <div className="flex items-center gap-4">
                        <div className="shrink-0 w-14 h-14 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center">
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
                        onClick={close}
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
                                autoComplete="off"
                                type="text"
                                placeholder="Nombre Completo"
                                value={nombre}
                                onChange={(e) => setNombre(e.target.value.replace(/\s+/g," "))}
                                className={`w-full rounded-2xl px-4 py-3 outline-none transition border
                                ${
                                    errorNombre
                                        ? "border-red-500 focus:ring-red-100 focus:border-red-500"
                                        : "border-gray-300 focus:ring-blue-100 focus:border-blue-500"
                                }
                                `}
                            />
                            {errorNombre && (
                                <p className="text-red-500 text-xs mt-2">
                                    {errorNombre}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-600 mb-2">
                                Correo
                            </label>
                            <input 
                                autoComplete="off"
                                type="email" 
                                placeholder="correo@gmail.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className={`w-full rounded-2xl border px-4 py-3 outline-none transition ${errorEmail
                                    ? "border-red-500 focus:ring-red-100 focus:border-red-500"
                                    :emailValido
                                        ? "border-green-500 focus:ring-green-100 focus:border-green-500"
                                        : "border-gray-300 focus:ring-blue-100 focus:border-blue-500"
                                }`}
                            />
                            {errorEmail && (
                                <p className="text-red-500 text-xs mt-2 flex gap-1">
                                    <X size={16}/> {errorEmail}
                                </p>
                            )}
                            {emailValido && (
                                <p className="text-green-600 text-xs mt-2">
                                    <Check size={16}/> Correo disponible
                                </p>
                            )}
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
                                autoComplete="new-password"
                                type={mostrarPassword ? "text" : "password"}
                                placeholder="********"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full rounded-2xl border border-gray-300 px-4 py-3 pr-24 outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition"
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
                                    title={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                                >
                                    {mostrarPassword ? (
                                        <EyeOff size={20} />
                                    ) : (
                                        <Eye size={20} />
                                    )}
                                </button>
                            </div>
                        </div>
                        <div className="mt-3">
                            <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
                                <div
                                    className={`h-full ${fortaleza.color} ${fortaleza.ancho} transition-all`}
                                />
                            </div>
                            <p className="text-xs text-gray-500 mt-2">
                                Seguridad: <span className={`font-semibold ${fortaleza.texto==="Débil" ? "text-red-600" : fortaleza.texto==="Media" ? "text-yellow-600" : "text-green-600"}`}>{fortaleza.texto}</span>
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                                La contraseña puede cambiarse posteriormente
                            </p>
                        </div>
                    </div>
                </div>
                <div className="p-6 border-t border-gray-100 flex flex-col-reverse sm:flex-row justify-end gap-4">
                    <button
                        onClick={() => {
                            if (!loading) close();
                        }}
                        className="w-full sm:w-auto px-5 py-3 rounded-2xl border border-gray-300 hover:bg-gray-100 font-medium transition cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button
                        onClick={crearUsuario}
                        disabled={loading}
                        className={`
                            w-full sm:w-auto px-6 py-3 rounded-2xl text-white font-semibold shadow-lg transition
                            ${loading
                                ? "bg-blue-400 cursor-not-allowed"
                                : "bg-blue-600 hover:bg-blue-700 cursor-pointer"
                            }
                        `}
                    >
                        {loading ? (
                            <span className="flex items-center gap-2 justify-center">
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>
                                Creando...
                            </span>
                        ) : (
                            
                            "Crear Usuario"
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}