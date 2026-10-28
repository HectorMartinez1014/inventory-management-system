import { useEffect, useState, useCallback } from "react"
import { supabase } from "../lib/supabase"
import type { Proveedor } from "../types"
import { Plus } from "lucide-react";
import ModalProveedor from "../components/modalProveedor";
import ModalConfirmar from "../components/modalConfirmacion";
import toast from "react-hot-toast";
import ModalDetalleProveedor from "../components/modalDetalleProveedor";


export default function Proveedores() {

    const [proveedores, setProveedores] = useState<Proveedor[]>([]);
    const [busqueda, setBusqueda] = useState("");
    const [cargando, setCargando] = useState(true);
    const [modalProveedor, setModalProveedor] = useState(false);
    const [proveedorEditar, setProveedorEditar] = useState<Proveedor | null>(null);
    const [modalConfirmacion, setModalConfirmacion] = useState(false);
    const [proveedorDesactivar, setProveedorDesactivar] = useState<Proveedor | null>(null);
    const [desactivando, setDesactivado] = useState(false);
    const [modalDetalle, setModalDetalle] = useState(false);
    const [proveedorDetalle, setProveedorDetalle] = useState<Proveedor | null>(null);
    const [filtroEstado, setFiltroEstado] = useState<"activos" | "inactivos" | "todos">("activos");

    const solicitarDesactivacion = (proveedor: Proveedor) => {
        setProveedorDesactivar(proveedor);
        setModalConfirmacion(true);
    }

    const desactivarProveedor = async () => {
        if (!proveedorDesactivar) return;
        setDesactivado(true);
        const { error } = await supabase
            .from("proveedores")
            .update({ activo: false })
            .eq("id", proveedorDesactivar.id);

        if (error) {
            console.error("Error al desactivar proveedor:", error);
            setDesactivado(false);
            return;
        }
        toast.success("Proveedor desactivado")
        setDesactivado(false);
        setModalConfirmacion(false);    
        setProveedorDesactivar(null);
        void cargarProveedores();
    }

    const reactivarProveedor = async (proveedor: Proveedor) => {
        const {error} = await supabase
            .from("proveedores")
            .update({ activo: true })
            .eq("id", proveedor.id)
        if (error) {
            console.error("Error al reactivar proveedor:", error);
            toast.error("No fue posible reactivar al proveedor");;
            return;
        }
        toast.success("Proveedor reactivado");
        void cargarProveedores();
    }

    const cargarProveedores = useCallback(async () => {
        setCargando(true);

        let consulta = supabase
            .from("proveedores")
            .select("*")
            .order("nombre", { ascending: true });

        if (filtroEstado === "activos") {
            consulta = consulta.eq("activo", true)
        }

        if (filtroEstado === "inactivos") {
            consulta = consulta.eq("activo", false)
        }

        const { data, error } = await consulta

        if (error) {
            console.error("Error al cargar proveedores:", error);
            setCargando(false);
            return;
        }
        setProveedores(data ?? []);
        setCargando(false);
    }, [filtroEstado]);

    useEffect(() => {
        void cargarProveedores();
    }, [cargarProveedores]);

    const proveedoresFiltrados = proveedores.filter((proveedor) => 
        proveedor.nombre.toLowerCase().includes(busqueda.toLowerCase())
    );

    return (
    <div className="space-y-6">

        {/* Encabezado */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">
                    Proveedores
                </h1>

                <p className="mt-1 text-sm text-gray-500">
                    Administra tus proveedores y sus productos.
                </p>
            </div>

            <button
                className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800"
                onClick={() => {
                    setProveedorEditar(null);
                    setModalProveedor(true);
                }}
            >
                <Plus size={18} />
                Nuevo proveedor
            </button>
        </div>


        {/* Controles */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex w-full flex-col gap-3 sm:flex-row">
                <div className="relative w-full sm:max-w-sm">
                    <input
                        type="text"
                        placeholder="Buscar proveedor..."
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
                    />
                </div>

                <select
                    value={filtroEstado}
                    onChange={(e) =>
                        setFiltroEstado(
                            e.target.value as "activos" | "inactivos" | "todos"
                        )
                    }
                    className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none transition focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
                >
                    <option value="activos">Activos</option>
                    <option value="inactivos">Inactivos</option>
                    <option value="todos">Todos</option>
                </select>

                <span className="text-sm text-gray-500">
                    {proveedoresFiltrados.length} proveedores
                </span>
            </div>
        </div>
        
        <div className="space-y-3 sm:hidden">
            {cargando ? (
                <div className="rounded-xl border border-gray-200 bg-white px-5 py-10 text-center text-sm text-gray-500">
                    Cargando proveedores...
                </div>
            ) : proveedoresFiltrados.length === 0 ? (
                <div className="rounded-xl border border-gray-200 bg-white px-5 py-10 text-center text-sm text-gray-500">
                    No hay proveedores
                </div>
            ) : (
                proveedoresFiltrados.map((proveedor) => (
                    <div
                        key={proveedor.id}
                        className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <h3 className="truncate font-semibold text-gray-900">
                                    {proveedor.nombre}
                                </h3>
                                <div className="mt-1">
                                    {proveedor.activo ? (
                                        <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                                            Activo
                                        </span>
                                    ) : (
                                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">
                                            Inactivo
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="mt-4 space-y-1.5 text-sm text-gray-600">
                            <p>
                                <span className="font-medium text-gray-700">
                                    Teléfono:
                                </span>{" "}
                                {proveedor.telefono || "Sin teléfono"}
                            </p>
                            <p className="break-all">
                                <span className="font-medium text-gray-700">
                                    Email:
                                </span>{" "}
                                {proveedor.email || "Sin email"}
                            </p>
                        </div>
                        <div className="mt-4 flex gap-2 border-t border-gray-100 pt-3">
                            <button
                                type="button"
                                onClick={() => {
                                    setProveedorDetalle(proveedor);
                                    setModalDetalle(true);
                                }}
                                className="flex-1 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
                            >
                                Ver
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setProveedorEditar(proveedor);
                                    setModalProveedor(true);
                                }}
                                className="flex-1 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
                            >
                                Editar
                            </button>
                            {proveedor.activo ? (
                                <button
                                    type="button"
                                    onClick={() => solicitarDesactivacion(proveedor)}
                                    className="flex-1 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                                >
                                    Desactivar
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => void reactivarProveedor(proveedor)}
                                    className="flex-1 rounded-lg px-3 py-2 text-sm font-medium text-green-600 transition hover:bg-green-50"
                                >
                                    Reactivar
                                </button>
                            )}
                        </div>
                    </div>
                ))
            )}
        </div>

        <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm sm:block">

            <div className="overflow-x-auto">

                <table className="w-full min-w-175 text-sm">

                    <thead className="border-b border-gray-200 bg-gray-50">
                        <tr>
                            <th className="px-5 py-3.5 text-left font-medium text-gray-500">
                                Proveedor
                            </th>

                            <th className="px-5 py-3.5 text-left font-medium text-gray-500">
                                Teléfono
                            </th>

                            <th className="px-5 py-3.5 text-left font-medium text-gray-500">
                                Email
                            </th>

                            <th className="px-5 py-3.5 text-right font-medium text-gray-500">
                                Acciones
                            </th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">

                        {cargando ? (

                            <tr>
                                <td
                                    colSpan={4}
                                    className="px-5 py-12 text-center text-gray-500"
                                >
                                    Cargando proveedores...
                                </td>
                            </tr>

                        ) : proveedoresFiltrados.length === 0 ? (

                            <tr>
                                <td
                                    colSpan={4}
                                    className="px-5 py-12 text-center text-gray-500"
                                >
                                    No hay proveedores.
                                </td>
                            </tr>

                        ) : (

                            proveedoresFiltrados.map((proveedor) => (

                                <tr
                                    key={proveedor.id}
                                    className="transition hover:bg-gray-50"
                                >

                                    <td className="px-5 py-4">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-gray-900">
                                                {proveedor.nombre}
                                            </span>
                                            
                                            {!proveedor.activo && (
                                                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">Inactivo</span>
                                            )}
                                        </div>
                                    </td>

                                    <td className="px-5 py-4 text-gray-600">
                                        {proveedor.telefono || "—"}
                                    </td>

                                    <td className="px-5 py-4 text-gray-600">
                                        {proveedor.email || "—"}
                                    </td>

                                    <td className="px-5 py-4">
                                        <div className="flex justify-end gap-2">

                                            <button
                                                onClick={() => {
                                                    setProveedorDetalle(proveedor);
                                                    setModalDetalle(true);
                                                }}
                                                className="rounded-md px-3 py-1.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 cursor-pointer"
                                            >
                                                Ver
                                            </button>

                                            <button
                                                className="rounded-md px-3 py-1.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 cursor-pointer"
                                                onClick={() => {
                                                    setProveedorEditar(proveedor);
                                                    setModalProveedor(true);
                                                }}
                                            >
                                                Editar
                                            </button>
                                            {proveedor.activo ? (
                                                <button
                                                    className="rounded-md px-3 py-1.5 text-sm font-medium text-red-600 transition hover:bg-red-50 cursor-pointer"
                                                    onClick={() => solicitarDesactivacion(proveedor)}
                                                >
                                                    Desactivar
                                                </button>
                                            ) : (
                                                <button
                                                    className="rounded-md px-3 py-1.5 text-sm font-medium text-green-600 transition hover:bg-green-50 cursor-pointer"
                                                    onClick={() => void reactivarProveedor(proveedor)}
                                                >
                                                    Reactivar
                                                </button>
                                            )}
                                            

                                        </div>
                                    </td>

                                </tr>

                            ))

                        )}

                    </tbody>

                </table>

            </div>

        </div>
        <ModalProveedor
            abierto={modalProveedor}
            proveedor={proveedorEditar}
            onClose={() => setModalProveedor(false)}
            onSave={() => {
                void cargarProveedores();
            }}
        />
        <ModalConfirmar
            open={modalConfirmacion}
            titulo="Desactivar proveedor"
            mensaje={
                proveedorDesactivar
                    ? `¿Deseas desactivar a "${proveedorDesactivar.nombre}"? El proveedor dejará de estar disponible para nuevas compras, pero su historial se conservará.`
                    : ""
            }
            textoConfirmar="Desactivar"
            cargando={desactivando}
            onClose={() => {
                if (desactivando) return;
                setModalConfirmacion(false);
                setProveedorDesactivar(null);
            }}
            onConfirm={() => void desactivarProveedor()}
        />

        <ModalDetalleProveedor
            open={modalDetalle}
            proveedor={proveedorDetalle}
            onClose={() => {
                setModalDetalle(false);
                setProveedorDetalle(null);
            }}
        />

    </div>
);
}