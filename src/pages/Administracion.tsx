import { useState, useEffect } from "react";
import { UserCog, Users, Store, ShieldCheck, Plus, Search, MoreVertical } from "lucide-react";
import type { Usuario } from "../types";
import { supabase } from "../lib/supabase";
import ModalNuevoUsuario from "../components/modalNuevoUsuario"

type UsuarioDB = Omit<Usuario, "sucursal"> & {
    sucursal: { nombre: string }[] | { nombre: string };
};

export default function Administracion () {
    const [busqueda, setBusqueda] = useState("");
    const [usuarios, setUsuarios] = useState<Usuario[]>([]);
    const [loading, setLoading] = useState(false);
    const [openModal, setOpenModal] = useState(false);

    const usuariosFiltrados = usuarios.filter((usuario) => 
        usuario.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        usuario.email.toLowerCase().includes(busqueda.toLowerCase())
    );

    const usuariosActivos = usuarios.length;

    const admins = usuarios.filter(
        (u) => u.rol === "admin"
    ).length;

    const usuariosTienda = usuarios.filter(
        (u) => u.rol === "tienda"
    ).length;

    const usuariosBodega = usuarios.filter(
        (u) => u.rol === "bodega"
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
                sucursal:sucursales!usuarios_sucursal_id_fkey(nombre)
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

    useEffect(() => {
        const cargar = async () => {
            await obtenerUsuarios();
        };
        void cargar();
    }, []);

    return (
        <div className="min-h-screen bg-gray-100 p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                    <div className="flex items-center gap-5">
                        <div className="w-18 h-18 rounded-3xl bg-blue-600 text-white flex items-center justify-center shadow-lg">
                            <UserCog size={34}/>
                        </div>
                        <div>
                            <h1 className="text-4xl font-bold text-gray-800">
                                Administración
                            </h1>
                            <p className="text-gray-500 mt-2 text-lg">
                                Gestiona usuarios, roles y accesos del sistema
                            </p>
                        </div>
                    </div>
                    <button 
                        onClick={() => setOpenModal(true)}
                        className="px-6 py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-lg transition flex items-center gap-3 cursor-pointer"
                    >
                        <Plus size={22}/>
                        Nuevo Usuario
                    </button>
                </div>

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
                <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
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
                    </div>
                    <div className="overflow-x-auto">
                        
                        <table className="w-full">
                            <thead className="bg-gray-50">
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
                            <tbody>
                                {usuariosFiltrados.map((usuario) => (
                                    <tr 
                                        key={usuario.id}
                                        className="border-t border-gray-100 hover:bg-gray-50 transition"
                                    >
                                        <td className="px-6 py-5">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg">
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
                                        <td className="px-6 py-5">
                                            <div className="flex justify-end">
                                                <button className="w-10 h-10 rounded-xl hover:bg-gray-100 flex items-center justify-center transition cursor-pointer">
                                                    <MoreVertical size={18}/>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                )}
            </div>
            <ModalNuevoUsuario
                open={openModal}
                onClose={() => setOpenModal(false)}
                onUsuarioCreado={obtenerUsuarios}
            />
        </div>
    )
}