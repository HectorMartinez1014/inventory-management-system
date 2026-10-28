import { useState, useEffect } from "react";
import { UserCog, Users, Store, ShieldCheck, Plus, Search, MoreVertical, Pencil, Mail, KeyRound, UserCheck, UserX, Building2 } from "lucide-react";
import type { Usuario } from "../types";
import { supabase } from "../lib/supabase";
import ModalNuevoUsuario from "../components/modalNuevoUsuario"
import ModalEditarUsuario from "../components/modalEditarUsuario";
import ModalResetPassword from "../components/ModalResetPassword";
import ModalCambiarCorreo from "../components/modalCambiarCorreo";
import GestionSucursales from "../components/GestionSucursales";
import toast from "react-hot-toast";

type UsuarioDB = Omit<Usuario, "sucursal"> & {
    sucursal: { id: number; nombre: string }[] | { id: number; nombre: string };
};

export default function Administracion () {
    const [busqueda, setBusqueda] = useState("");
    const [usuarios, setUsuarios] = useState<Usuario[]>([]);
    const [loading, setLoading] = useState(false);
    const [openModal, setOpenModal] = useState(false);
    const [openEditar, setOpenEditar] = useState(false);
    const [openResetPassword, setOpenResetPassword] = useState(false);
    const [menuAbierto, setMenuAbierto] = useState<string | null>(null);
    const [openCambiarCorreo, setOpenCambiarCorreo] = useState(false);
    const [menuPosicion, setMenuPosicion] = useState({
        top: 0,
        left: 0
    });
    const [usuarioSeleccionado, setUsuarioSeleccionado] = useState<Usuario | null>(null);
    const [seccionActiva, setSeccionActiva] = useState<"usuarios" | "sucursales">("usuarios");

    const usuariosFiltrados = usuarios.filter((usuario) => 
        usuario.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        usuario.email.toLowerCase().includes(busqueda.toLowerCase())
    );

    const usuariosActivos = usuarios.filter(
        (u) => u.activo
    ).length;

    const admins = usuarios.filter(
        (u) => u.rol === "admin" && u.activo
    ).length;

    const usuariosTienda = usuarios.filter(
        (u) => u.rol === "tienda" && u.activo
    ).length;

    const usuariosBodega = usuarios.filter(
        (u) => u.rol === "bodega" && u.activo
    ).length;


    const obtenerUsuarios = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from("usuarios")
            .select(`
                id,
                nombre,
                email,
                rol,
                created_at,   
                activo, 
                sucursal:sucursales!usuarios_sucursal_id_fkey(id, nombre)
            `)
            .order("nombre");
        if (error) {
            console.log(error)
        } else if(data) {
            const usuariosFormateados: Usuario[] = data.map((usuario: UsuarioDB) => ({
                ...usuario,
                sucursal: Array.isArray(usuario.sucursal)
                    ? usuario.sucursal[0]
                    : usuario.sucursal
            }));
            setUsuarios(usuariosFormateados);
            console.log(data)
        }
        setLoading(false);
    }

    const obtenerColorRol = (rol: string) => {
        switch (rol) {
            case "admin":
                return "bg-red-100 text-red-700";
            case "bodega":
                return "bg-blue-100 text-blue-700";
            case "tienda":
                return "bg-yellow-100 text-yellow-700";
            default:
                return "bg-gray-100 text-gray-700";
        }
    };

    const cambiarEstadoUsuario = async (
        id: string,
        activo: boolean
    ) => {
        const { error } = await supabase
            .from("usuarios")
            .update({ activo })
            .eq("id", id);

        if (error) {
            toast.error("Error al actualizar usuario");
            return;
        }
        toast.success(
            activo
                ? "Usuario activado"
                : "Usuario desactivado"
        );
        await obtenerUsuarios();
    }

    const obtenerColorAvatar = (rol: string) => {
        switch (rol) {
            case "admin":
                return "bg-red-100 text-red-700"
            case "bodega":
                return "bg-blue-100 text-blue-700"
            case "tienda":
                return "bg-yellow-100 text-yellow-700"
            default:
                return "bg-gray-100 text-gray-700"
        }
    };
    const obtenerBordeRol = (rol: string) => {
        switch (rol) {
            case "admin":
                return "border-l-red-500"
            case "bodega":
                return "border-l-blue-500"
            case "tienda":
                return "border-l-yellow-500"
            default:
                return "border-l-gray-500"
        }
    };

    useEffect(() => {
        const cargar = async () => {
            await obtenerUsuarios();
        };
        void cargar();
    }, []);

    return (
        <div className="bg-slate-50 p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                    <div className="flex items-center gap-5">
                        <div className="w-18 h-18 rounded-3xl md:bg-blue-600 md:text-white flex items-center justify-center md:shadow-lg">
                            <UserCog size={34}/>
                        </div>
                        <div>
                            <h1 className="text-2xl md:text-4xl font-bold text-gray-800">
                                Administración
                            </h1>
                            <p className="text-gray-500 mt-2 text-lg">
                                Gestiona usuarios, accesos y sucursales del sistema.
                            </p>
                        </div>
                    </div>
                    {seccionActiva === "usuarios" && (
                        <button 
                            onClick={() => setOpenModal(true)}
                            className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl bg-blue-600 px-6 py-4 font-semibold text-white shadow-lg transition hover:bg-blue-700 lg:w-auto"
                        >
                            <Plus size={22}/>
                            Nuevo Usuario
                        </button>
                    )}
                </div>

                <div className="flex gap-2 rounded-2xl border border-gray-200 bg-white p-2 shadow-sm">
                    <button
                        type="button"
                        onClick={() => setSeccionActiva("usuarios")}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold tarnsition ${
                            seccionActiva === "usuarios"
                                ? "bg-blue-600 text-white shadow-sm"
                                : "text-gray-600 hover:bg-gray-100 cursor-pointer"
                        }`}
                    >
                        <Users size={19}/>
                        Usuarios
                    </button>
                    <button
                        type="button"
                        onClick={() => setSeccionActiva("sucursales")}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold transition ${
                            seccionActiva === "sucursales"
                                ? "bg-blue-600 text-white shadow-sm"
                                : "text-gray-600 hover:bg-gray-100 cursor-pointer"
                        }`}
                    >
                        <Building2 size={19}/>
                        Sucursales
                    </button>
                </div>
                {seccionActiva === "usuarios" && (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
                            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-gray-500 text-sm">
                                            Usuarios Activos
                                        </p>
                                        <h2 className="text-4xl font-bold text-gray-800 mt-3">
                                            {usuariosActivos}
                                        </h2>
                                    </div>
                                    <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center">
                                        <Users size={28}/>
                                    </div>
                                </div>
                            </div>
                            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm"> 
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-gray-500 text-sm">
                                            Administradores
                                        </p>
                                        <h2 className="text-4xl font-bold text-red-600 mt-3">
                                            {admins}
                                        </h2>
                                    </div>
                                    <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center">
                                        <ShieldCheck size={28}/>
                                    </div>
                                </div>
                            </div>
                            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-gray-500 text-sm">
                                            Usuarios tienda
                                        </p>
                                        <h2 className="text-4xl font-bold text-yellow-600 mt-3">
                                            {usuariosTienda}
                                        </h2>
                                    </div>
                                    <div className="w-14 h-14 rounded-2xl bg-yellow-100 text-yellow-700 flex items-center justify-center">
                                        <Store size={28}/>
                                    </div>
                                </div>
                            </div>
                            <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-gray-500 text-sm">
                                            Usuarios Bodega
                                        </p>
                                        <h2 className="text-4xl font-bold text-green-600 mt-3">
                                            {usuariosBodega}
                                        </h2>
                                    </div>
                                    <div className="w-14 h-14 rounded-2xl bg-green-100 text-green-700 flex items-center justify-center">
                                        <UserCog size={28}/>
                                    </div>
                                </div>
                            </div>
                        </div>
                        {loading ? (
                            <div className="p-10 text-center text-gray-500">
                                Cargando usuarios...
                            </div>
                        ) : (
                        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-visible">
                            <div className="p-6 border-b border-gray-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                                <div>
                                    <h2 className="text-2xl font-bold text-gray-800">
                                        Usuarios del sistema
                                    </h2>
                                    <p className="text-gray-500 mt-1">
                                        Administra accesos y permisos
                                    </p>
                                </div>
                                <div className="relative w-full lg:w-96">
                                    <Search 
                                        size={20}
                                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                                    />
                                    <input 
                                        type="text" 
                                        placeholder="Buscar usuario..."
                                        value={busqueda}
                                        onChange={(e) => setBusqueda(e.target.value)}
                                        className="w-full pl-12 pr-4 py-3 rounded-2xl border border-gray-300 outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition"
                                    />
                                </div>
                                <p className="text-sm text-gray-500">
                                    {usuariosFiltrados.length} Usuarios encontrados
                                </p>
                            </div>
                                <div className="hidden md:block overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="sticky top-0 bg-gray-50 z-10">
                                            <tr className="text-left">
                                                <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                                                    Usuario
                                                </th>
                                                <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                                                    Rol
                                                </th>
                                                <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                                                    Sucursal
                                                </th>
                                                <th className="px-6 py-4 text-sm font-semibold text-gray-600">
                                                    Estado
                                                </th>
                                                <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-right">
                                                    Acciones
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="overflow-visible">
                                            {usuariosFiltrados.map((usuario) => (
                                                <tr 
                                                    key={usuario.id}
                                                    className="border-t border-gray-100 hover:bg-gray-50 transition overflow-visible"
                                                >
                                                    <td className="px-6 py-5">
                                                        <div className="flex items-center gap-4">
                                                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-lg ${obtenerColorAvatar(usuario.rol)}`}>
                                                                {usuario.nombre.charAt(0)}
                                                            </div>
                                                            <div>
                                                                <p className="font-semibold text-gray-800">
                                                                    {usuario.nombre}
                                                                </p>
                                                                <p className="text-sm text-gray-500">
                                                                    {usuario.email}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-5">
                                                        <span
                                                            className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${obtenerColorRol(usuario.rol)}`}
                                                        >
                                                            {usuario.rol}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-5 text-gray-700 font-medium">
                                                        {usuario.sucursal?.nombre || "Sin sucursal"}
                                                    </td>
                                                    <td className="px-6 py-5">
                                                        <span
                                                            className={`px-3 py-1 rounded-full text-xs font-bold ${
                                                                usuario.activo
                                                                    ? "bg-green-100 text-green-700"
                                                                    : "bg-red-100 text-red-700" 
                                                            }`}
                                                        >
                                                            {usuario.activo
                                                                ? "Activo" 
                                                                : "Inactivo"}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-5 relative overflow-visible">
                                                        <div className="flex justify-end gap-2 items-center">

                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();

                                                                        const rect = e.currentTarget.getBoundingClientRect();

                                                                        setMenuPosicion({
                                                                            top: rect.bottom - 180,
                                                                            left: rect.left - 200
                                                                        });

                                                                        setUsuarioSeleccionado(usuario);

                                                                        setMenuAbierto(
                                                                            menuAbierto === usuario.id
                                                                                ? null
                                                                                : usuario.id
                                                                        );
                                                                    }}
                                                                    className="w-10 h-10 rounded-xl hover:bg-gray-100 flex items-center justify-center transition cursor-pointer"
                                                                >
                                                                    <MoreVertical size={18}/>
                                                                </button>
                                                                
                                                                
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <div className="md:hidden p-1 space-y-4">
                                    {usuariosFiltrados.map((usuario) => (
                                        <div
                                            key={usuario.id}
                                            className={`bg-white border border-gray-200 border-l-4 rounded-2xl p-5 shadow-sm ${obtenerBordeRol(usuario.rol)}`}
                                            
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className={`shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-xl ${obtenerColorAvatar(usuario.rol)}`}>
                                                    {usuario.nombre.charAt(0)}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-semibold text-gray-800 leading-tight">
                                                        {usuario.nombre}
                                                    </p>
                                                    <p className="text-sm text-gray-500 truncate" title={usuario.email}>
                                                        {usuario.email}
                                                    </p>
                                                </div>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        const rect = e.currentTarget.getBoundingClientRect();
                                                        setMenuPosicion({
                                                            top:rect.bottom,
                                                            left: rect.left -200,
                                                        });
                                                        setUsuarioSeleccionado(usuario);

                                                        setMenuAbierto(
                                                            menuAbierto === usuario.id ? null : usuario.id
                                                        );
                                                    }}
                                                    className="shrink-0 w-10 h-10 rounded-xl hover:bg-gray-100 flex items-center justify-center"
                                                >
                                                    <MoreVertical size={18} />
                                                </button>
                                            </div>
                                            <div className="mt-5 grid grid-cols-2 gap-4">
                                                <div>
                                                    <p className="text-xs text-gray-400 uppercase">
                                                        Rol
                                                    </p>
                                                    <span className={`inline-block mt-1 px-3 py-1 rounded-full text-xs font-bold ${obtenerColorRol(usuario.rol)}`}>
                                                        {usuario.rol}
                                                    </span>
                                                </div>
                                                <div>
                                                    <p className="text-xs text-gray-400 uppercase">
                                                        Estado
                                                    </p>
                                                    <span
                                                        className={`inline-block mt-1 px-3 py-1 rounded-full text-xs font-bold ${
                                                            usuario.activo
                                                                ? "bg-green-100 text-green-700"
                                                                : "bg-red-100 text-red-700"
                                                        }`}
                                                    >
                                                        {usuario.activo ? "Activo" : "Inactivo"}
                                                    </span>
                                                </div>
                                                <div className="col-span-2">
                                                    <p className="text-xs text-gray-400 uppercase">
                                                        Sucursal
                                                    </p>
                                                    <p className="mt-1 font-medium text-gray-700">
                                                        {usuario.sucursal.nombre || "Sin sucursal"}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                )}
                {seccionActiva === "sucursales" && (
                    <GestionSucursales/>
                )}
            </div>
            {menuAbierto && (
                <>
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setMenuAbierto(null)}
                    />

                    <div
                        className="fixed w-56 bg-white border border-gray-200 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
                        style={{
                            top: menuPosicion.top,
                            left: menuPosicion.left
                        }}
                    >
                        <button
                            className={`flex justify-evenly w-full text-left px-4 py-3 transition text-sm font-medium cursor-pointer
                                ${
                                    usuarioSeleccionado?.activo
                                        ? "text-red-600 hover:bg-red-50"
                                        : "text-green-600 hover:bg-green-50"
                                }
                            `}
                            onClick={() => {
                                if (!usuarioSeleccionado) return;

                                void cambiarEstadoUsuario(
                                    usuarioSeleccionado.id,
                                    !usuarioSeleccionado.activo
                                );

                                setMenuAbierto(null);
                            }}
                        >
                            {usuarioSeleccionado?.activo
                                ? <UserX size={16}/>
                                : <UserCheck size={16}/>
                            }
                            {usuarioSeleccionado?.activo
                                ? "Descativar usuario"
                                : "Activar usuario"
                            }
                        </button>

                        <button
                            className="flex justify-evenly w-full text-left px-4 py-3 hover:bg-gray-50 transition text-sm font-medium cursor-pointer text-gray-700"
                            onClick={() => {
                                setOpenEditar(true);
                                setMenuAbierto(null);
                            }}
                        >
                            <Pencil size={16}/> 
                            <p>Editar usuario</p>
                        </button>

                        <button
                            className="flex justify-evenly w-full text-left px-4 py-3 hover:bg-gray-50 transition text-sm font-medium cursor-pointer text-gray-700 border-t border-gray-100"
                            onClick={() => {
                                setOpenResetPassword(true);
                                setMenuAbierto(null);
                            }}
                        >   
                            <KeyRound size={16}/>
                            Resetear contraseña
                        </button>
                        <button
                            className="flex justify-evenly w-full text-left px-4 py-3 hover:bg-gray-50 transition text-sm font-medium cursor-pointer text-gray-700 border-t border-gray-100"
                            onClick={() => {
                                setOpenCambiarCorreo(true);
                                setMenuAbierto(null);
                            }}
                        >
                            <Mail size={16}/>
                            Cambiar Correo
                        </button>
                    </div>
                </>
            )}
            <ModalNuevoUsuario
                open={openModal}
                onClose={() => setOpenModal(false)}
                onUsuarioCreado={obtenerUsuarios}
            />
            <ModalEditarUsuario
                open={openEditar}
                onClose={() => setOpenEditar(false)}
                usuario={usuarioSeleccionado}
                onUsuarioActualizado={obtenerUsuarios}
            />
            <ModalResetPassword
                open={openResetPassword}
                onClose={() => setOpenResetPassword(false)}
                usuario={usuarioSeleccionado}
            />
            <ModalCambiarCorreo
                open={openCambiarCorreo}
                onClose={() => setOpenCambiarCorreo(false)}
                usuario={usuarioSeleccionado}
                onActualizarCorreo={obtenerUsuarios}
            />
        </div>
    )
}