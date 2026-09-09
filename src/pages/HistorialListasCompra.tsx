import { useEffect, useState } from "react"
import { Eye, RefreshCw, Search, ClipboardList } from "lucide-react"
import toast from "react-hot-toast"
import { supabase } from "../lib/supabase"
import type { HistorialListasCompras } from "../types"
import ModalDetalleListaCompra from "../components/modalDetalleListaCompra"

export default function HistorialListasCompra() {
    const [listas, setListas] = useState<HistorialListasCompras[]>([]);
    const [cargando, setCargando] = useState(false);
    const [busqueda, setBusqueda] = useState("");
    const [filtroEstado, setFiltroEstado] = useState("todos");
    const [listaSeleccionada, setListaSeleccionada] = useState<HistorialListasCompras | null>(null);
    const [modalDetalle, setModalDetalle] = useState(false);

    const cargarHistorial = async () => {
        setCargando(true);
        const { data, error } = await supabase.rpc(
            "obtener_historial_listas_compra"
        );
        if (error) {
            console.error("Error al cargar historial:", error);
            toast.error("Error al cargar el historial");
            setCargando(false);
            return;
        }
        setListas(data ?? []);
        setCargando(false);
    };

    useEffect(() => {
        void cargarHistorial();
    }, []);

    const listasFiltradas = listas.filter((listas) => {
        const coincideBusqueda = 
            listas.proveedor_nombre
                .toLowerCase()
                .includes(busqueda.toLowerCase()) ||
            listas.id.toString().includes(busqueda);
        const coincideEstado =
            filtroEstado === "todos" ||
            listas.estado === filtroEstado;

        return coincideBusqueda && coincideEstado;
    });

    const manejarEstadoActualizado = (listaId: number, nuevoEstado: "completada" | "cancelada") => {
        setListas((actuales) => 
            actuales.map((lista) => 
                lista.id === listaId
                    ? { ...lista, estado: nuevoEstado }
                    : lista
            )
        );
        setListaSeleccionada((actual) => 
            actual
                ? { ...actual, estado: nuevoEstado }
                : actual
        );
    };

    const formatearFecha = (fecha: string) => {
        return new Date(fecha).toLocaleString("es-MX", {
            dateStyle: "short",
            timeStyle: "short",
        });
    };

    const formatearMoneda = (valor: number) => {
        return Number(valor).toLocaleString("es-MX", {
            style: "currency",
            currency: "MXN",
        });
    };

    const obtenerTextoTipo = (tipo: HistorialListasCompras["tipo_lista"]) => {
        return tipo === "general" ? "General" : "Proveedor";
    };

    const obtenerEstado = (estado: HistorialListasCompras["estado"]) => {
        switch (estado) {
            case "generada":
                return "bg-blue-50 text-blue-700";
            case "completada":
                return "bg-green-50 text-green-700";
            case "cancelada":
                return "bg-red-50 text-red-700";
            default:
                return "bg-gray-500 text-gray-700";
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold text-gray-900">
                        Historial de listas de compra
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Consulte las listas de compra que han sido generadas
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => void cargarHistorial()}
                    disabled={cargando}
                    className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                    <RefreshCw size={18} className={cargando ? "animate-spin" : ""}/>
                    Actualizar
                </button>
            </div>
            <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row">
                <div className="relative flex-1">
                    <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                    <input 
                        type="text"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        placeholder="Buscar por proveedor o por número de lista..."
                        className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-gray-400 focus:bg-white"
                    />
                </div>
                <select
                    value={filtroEstado}
                    onChange={(e) => setFiltroEstado(e.target.value)}
                    className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-gray-400 cursor-pointer"
                >
                    <option value="todos">Todos los estados</option>
                    <option value="generada">Generadas</option>
                    <option value="completada">Completadas</option>
                    <option value="cancelada">Canceladas</option>
                </select>
            </div>
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                {cargando ? (
                <div className="flex min-h-75 items-center justify-center">
                    <div className="flex items-center gap-3 text-sm text-gray-500">
                        <RefreshCw size={20} className="animate-spin"/>
                        Cargando historial...
                    </div>
                </div>
                ) : listasFiltradas.length === 0 ? (
                    <div className="flex min-h-75 flex-col items-center justify-center px-6 text-center">
                        <ClipboardList size={42} className="text-gray-300"/>
                        <h3 className="mt-4 text-sm font-medium text-gray-900">
                            No hay listas de compra
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                            No se encontraron listas con los filtros actuales.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="border-b border-gray-200 bg-gray-50">
                                <tr>
                                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        Lista
                                    </th>
                                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        Fecha
                                    </th>
                                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        Proveedor
                                    </th>
                                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        Tipo
                                    </th>
                                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        Productos
                                    </th>
                                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        Total
                                    </th>
                                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        Estado
                                    </th>
                                    <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                        Acción
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {listasFiltradas.map((lista) => (
                                    <tr
                                        key={lista.id}
                                        className="transition hover:bg-gray-50"
                                    >
                                        <td className="px-4 py-5">
                                            <span className="font-medium text-gray-900">#{lista.id}</span>
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-600">
                                            {formatearFecha(lista.fecha_generacion)}
                                        </td>
                                        <td className="px-5 py-4 text-sm font-medium text-gray-800">
                                            {lista.proveedor_nombre}
                                        </td>
                                        <td className="px-5 py-4">
                                            <span className="text-sm text-gray-600">
                                                {obtenerTextoTipo(lista.tipo_lista)}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4 text-sm text-gray-600">
                                            {lista.cantidad_productos}
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-4 text-sm font-medium text-gray-800">
                                            {formatearMoneda(lista.total_estimado)}
                                        </td>
                                        <td className="px-5 py-4">
                                            <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${obtenerEstado(lista.estado)}`}>
                                                {lista.estado}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setListaSeleccionada(lista);
                                                    setModalDetalle(true);
                                                }}
                                                className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer"
                                            >
                                                <Eye size={16}/> Ver
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
            {!cargando && (
                <p className="text-sm text-gray-500">
                    Mostrando {listasFiltradas.length} de {listas.length} listas
                </p>
            )}
            <ModalDetalleListaCompra
                open={modalDetalle}
                lista={listaSeleccionada}
                onClose={() => {
                    setModalDetalle(false)
                    setListaSeleccionada(null)
                }}
                onEstadoActualizado={manejarEstadoActualizado}
            />
        </div>
    )
}