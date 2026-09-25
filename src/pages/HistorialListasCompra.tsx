import { useEffect, useState } from "react"
import { Eye, RefreshCw, Search, ClipboardList, ArrowLeft, Pencil } from "lucide-react"
import { useNavigate } from "react-router-dom"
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
    const navigate = useNavigate();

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
                return "bg-emerald-50 text-emerald-700";
            case "cancelada":
                return "bg-red-50 text-red-700";
            default:
                return "bg-gray-100 text-gray-600";
        }
    };

    const obtenerTextoEstado = (
        estado: HistorialListasCompras["estado"]
    ) => {
        switch (estado) {
            case "generada":
                return "Generada";
            case "completada":
                return "Completada";
            case "cancelada":
                return "Cancelada";
            default:
                return estado;
        }
    };

    const retomarLista = (lista: HistorialListasCompras) => {
        navigate("/listas-compra", {
            state: {
                listaId: lista.id,
            }
        })
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
                        Historial de listas de compra
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Consulte las listas de compra que han sido generadas
                    </p>
                </div>
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                    <button
                        type="button"
                        onClick={() => navigate("/listas-compra")}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5  text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 sm:w-auto cursor-pointer"
                    >
                        <ArrowLeft size={18}/>
                        Volver a listas
                    </button>
                    <button
                        type="button"
                        onClick={() => void cargarHistorial()}
                        disabled={cargando}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto cursor-pointer"
                    >
                        <RefreshCw size={18} className={cargando ? "animate-spin" : ""}/>
                        Actualizar
                    </button>
                </div>
            </div>
            <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 sm:flex-row">
                <div className="relative flex-1">
                    <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                        type="text"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        placeholder="Buscar por proveedor o número de lista..."
                        className="w-full rounded-xl border border-gray-200 bg-gray-50/50 py-2.5 pl-10 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                    />
                </div>

                <select
                    value={filtroEstado}
                    onChange={(e) => setFiltroEstado(e.target.value)}
                    className="w-full cursor-pointer rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-2.5 text-sm text-gray-700 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 sm:w-auto sm:min-w-48"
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
                    <>
                        <div className="hidden overflow-x-auto md:block">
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
                                                    {obtenerTextoEstado(lista.estado)}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setListaSeleccionada(lista);
                                                            setModalDetalle(true);
                                                        }}
                                                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                                                    >
                                                        <Eye size={16}/> Ver
                                                    </button>
                                                    {lista.estado === "generada" && (
                                                        <button
                                                            type="button"
                                                            onClick={() => retomarLista(lista)}
                                                            className="flex cursor-pointer items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-100"
                                                        >
                                                            <Pencil size={16}/>
                                                            Retomar
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="space-y-3 p-3 md:hidden">
                            {listasFiltradas.map((lista) => (
                                <div key={lista.id} className="rounded-xl border border-gray-200 bg-white p-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                                Lista
                                            </p>
                                            <p className="mt-1 text-base font-bold text-gray-900">
                                                #{lista.id}
                                            </p>
                                        </div>
                                        <span className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${obtenerEstado(lista.estado)}`}>
                                            {obtenerTextoEstado(lista.estado)}
                                        </span>
                                    </div>
                                    <div className="mt-3 text-sm text-gray-500">
                                        {formatearFecha(lista.fecha_generacion)}
                                    </div>
                                    <div className="mt-4">
                                        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                            Proveedor
                                        </p>
                                        <p className="mt-1 text-sm font-medium text-gray-800">
                                            {lista.proveedor_nombre || "Lista general"}
                                        </p>
                                    </div>
                                    <div className="mt-4 grid grid-cols-2 gap-2">
                                        <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                                            <p className="text-xs text-gray-400">
                                                Tipo
                                            </p>
                                            <p className="mt-1 text-sm font-medium text-gray-800">
                                                {obtenerTextoTipo(lista.tipo_lista)}
                                            </p>
                                        </div>
                                        <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                                            <p className="text-xs text-gray-400">
                                                Productos
                                            </p>
                                            <p className="mt-1 text-sm font-medium text-gray-800">
                                                {lista.cantidad_productos}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3">
                                        <p className="text-xs font-medium text-blue-600">
                                            Total estimado
                                        </p>
                                        <p className="mt-1 text-lg font-bold text-gray-900">
                                            {formatearMoneda(lista.total_estimado)}
                                        </p>
                                    </div>
                                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setListaSeleccionada(lista);
                                                setModalDetalle(true);
                                            }}
                                            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                                        >
                                            <Eye size={17}/>
                                            Ver detalle
                                        </button>
                                        {lista.estado === "generada" && (
                                            <button
                                                type="button"
                                                onClick={() => retomarLista(lista)}
                                                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-medium text-blue-700 transition hover:bg-blue-100"
                                            >
                                                <Pencil size={17}/> Retomar lista
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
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