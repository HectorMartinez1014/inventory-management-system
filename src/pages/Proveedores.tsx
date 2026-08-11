import { useEffect, useState } from "react"
import { supabase } from "../lib/supabase"
import type { Proveedor } from "../types"
import { Plus } from "lucide-react";
import ModalProveedor from "../components/modalProveedor";


export default function Proveedores() {

    const [proveedores, setProveedores] = useState<Proveedor[]>([]);
    const [busqueda, setBusqueda] = useState("");
    const [cargando, setCargando] = useState(true);
    const [modalProveedor, setModalProveedor] = useState(false);
    const [proveedorEditar, setProveedorEditar] = useState<Proveedor | null>(null);

    const cargarProveedores = async () => {
        setCargando(true);
        const { data, error } = await supabase
            .from("proveedores")
            .select("*")
            .order("nombre", { ascending: true });
        if (error) {
            console.error("Error al cargar proveedores:", error);
            setCargando(false);
            return;
        }
        setProveedores(data ?? []);
        setCargando(false);
    };

    useEffect(() => {
        cargarProveedores()
    }, []);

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
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800"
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

            <div className="relative w-full sm:max-w-sm">
                <input
                    type="text"
                    placeholder="Buscar proveedor..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-gray-400 focus:ring-2 focus:ring-gray-100"
                />
            </div>

            <span className="text-sm text-gray-500">
                {proveedoresFiltrados.length} proveedores
            </span>

        </div>


        {/* Tabla */}
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

            <div className="overflow-x-auto">

                <table className="w-full min-w-[700px] text-sm">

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
                                        <span className="font-medium text-gray-900">
                                            {proveedor.nombre}
                                        </span>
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
                                                className="rounded-md px-3 py-1.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
                                            >
                                                Ver
                                            </button>

                                            <button
                                                className="rounded-md px-3 py-1.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
                                                onClick={() => {
                                                    setProveedorEditar(proveedor);
                                                    setModalProveedor(true);
                                                }}
                                            >
                                                Editar
                                            </button>

                                            <button
                                                className="rounded-md px-3 py-1.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
                                            >
                                                Eliminar
                                            </button>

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

    </div>
);
}