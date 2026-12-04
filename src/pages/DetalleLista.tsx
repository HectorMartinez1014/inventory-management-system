import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom"
import { supabase } from "../lib/supabase";
import type { ListaDetalle } from "../types";
import ModalAgregarProductoLista from "../components/modalAgregarProductoLista";
import ModalEditarCantidad from "../components/modalEditarCantidad";
import ModalConfirmarEliminar from "../components/modalConfirmarEliminar";
import { formatearCantidad } from "../utils/formatearCantidad";
import toast from "react-hot-toast";
import { useAuth } from "../context/useAuth";

import {
    ArrowLeft,
    Store,
    Package,
    CalendarDays,
    Search,
    Plus,
    Pencil,
    Trash2,
    ClipboardList,
    SearchX,
    AlertTriangle,
    LoaderCircle,
} from "lucide-react";

type ItemLista = ListaDetalle["detalle_lista"][number] & {
    cantidad_surtida?: number | null;
};

export default function DetalleLista() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [busqueda, setBusqueda] = useState("");
    const [lista, setLista] = useState<ListaDetalle | null>(null);
    const [loading, setLoading] = useState(true);
    const [mostrarModal, setMostrarModal] = useState(false);
    const [mostrarModalCantidad, setMostrarModalCantidad] = useState(false);
    const [mostrarModalEliminar, setMostrarModalEliminar] = useState(false);
    const [detalleEliminar, setDestalleEliminar] = useState<number | null>(null);
    const [detalleEditar, setDetalleEditar] = useState<number | null>(null);
    const [nombre, setNombre] = useState("");
    const [autorizacionComprobada, setAutorizacionComprobada] = useState(false);
    const { esAdmin } = useAuth();

    const [mostrarModalEliminarAdmin, setMostrarModalEliminarAdmin] = useState(false);
    const [procesandoEliminacion, setProcesandoEliminacion] = useState(false);
    const [cantidadSurtidaEliminar, setCantidadSurtidaEliminar] = useState(0);


    const cargarLista = useCallback(async () => {

        const { data, error } = await supabase
            .from("listas")
            .select(`
                id,
                fecha,
                estado,
                creada_automaticamente,
                sucursal: sucursal_id(id, nombre),
                detalle_lista(
                    id,
                    cantidad,
                    cantidad_surtida,
                    producto:producto_id(
                        id,
                        nombre,
                        codigo_barras,
                        requiere_peso,
                        unidad_stock,
                        unidad_compra,
                        factor_compra
                    )
                )    
            `)
            .eq("id", id)
            .order("id", {
                foreignTable: "detalle_lista",
                ascending: true,
            })
            .single<ListaDetalle>();
        if (error) {
            console.error(error);
            setAutorizacionComprobada(true);
        } else {
            const claveSesion = `listas_sucursal_autorizada_${data.sucursal.id}`;

            if (sessionStorage.getItem(claveSesion) !== "true") {
                setLista(null);
                setAutorizacionComprobada(true);
                navigate("/listas", { replace: true });
                return;
            }

            setLista(data);
            setAutorizacionComprobada(true);
        }
    }, [id, navigate]);

    const productosFiltrados = lista?.detalle_lista.filter((item) => {
        const busquedaNormalizada = busqueda.trim().toLowerCase();

        const nombreProducto = item.producto.nombre?.toLowerCase() ?? "";
        const codigoBarras = item.producto.codigo_barras?.toLowerCase() ?? "";

        return (
            nombreProducto.includes(busquedaNormalizada) ||
            codigoBarras.includes(busquedaNormalizada)
        );
    }) ?? [];

    useEffect(() => {
        const cargar = async () => {
            setLoading(true);
            await cargarLista();
            setLoading(false);
        };

        void cargar();
    }, [cargarLista]);

    useEffect(() => {
        if (!id) return;
        const channel = supabase
            .channel(`detalle-lista-${id}`)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "detalle_lista",
                    filter: `lista_id=eq.${id}`,
                },
                (payload) => {
                    console.log("Realtime", payload.eventType, payload)
                    void cargarLista();
                }
            )
            .on(
                "postgres_changes",
                {
                    event: "UPDATE",
                    schema: "public",
                    table: "listas",
                    filter: `id=eq.${id}`,
                },
                (payload) => {
                    const listaNueva = payload.new as {
                        estado: string;
                    };
                    setLista((prev) =>
                        prev
                            ? {
                                ...prev,
                                estado: listaNueva.estado as ListaDetalle["estado"],
                            }
                            : prev
                    );
                }
            )
            .subscribe();
        return () => {
            void supabase.removeChannel(channel);
        };
    }, [id, cargarLista]);

    if (loading || !autorizacionComprobada) {
        return (
            <div className="min-h-screen bg-gray-100 flex items-center justify-center">
                <p>Cargando lista...</p>
            </div>
        )
    }
    if (!lista) {
        return (
            <div className="min-h-screen bg-gray-100 flex items-center justify-center">
                <p className="text-red-500">No se encontro la lista</p>
            </div>
        );
    }

    const pendiente = lista.estado === "pendiente" || lista.estado === "surtiendo";

    function obtenerTextoCantidad(item: ItemLista) {
        return formatearCantidad(
            item.cantidad,
            item.producto.unidad_stock,
            item.producto.unidad_compra,
            item.producto.factor_compra
        )
    }
    const estadoPendiente = lista.estado === "pendiente";
    const estadoSurtiendo = lista.estado === "surtiendo";

    const confirmarEliminacion = async () => {
        if (!detalleEliminar) return;

        setProcesandoEliminacion(true);

        try {
            const { data, error } = await supabase.rpc(
                "gestionar_eliminacion_producto_lista",
                {
                    p_detalle_id: detalleEliminar,
                    p_motivo: null,
                }
            );

            if (error) {
                console.error("Error al gestionar eliminación:", error);
                toast.error(error.message || "No fue posible procesar la eliminación");
                throw error;
            }

            const respuesta = data as {
                resultado?: string;
                solicitud_id?: number;
            } | null;

            if (respuesta?.resultado === "eliminado") {
                toast.success("Producto eliminado correctamente");
            } else if (respuesta?.resultado === "solicitud_creada") {
                toast.success("Solicitud enviada a los administradores");
            } else {
                toast.error("La operación no devolvió un resultado válido");
                throw new Error("Respuesta inesperada al gestionar la eliminación");
            }

            await cargarLista();

            setMostrarModalEliminar(false);
            setMostrarModalEliminarAdmin(false);
            setDestalleEliminar(null);
            setCantidadSurtidaEliminar(0);
        } finally {
            setProcesandoEliminacion(false);
        }
    };


    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-6">
            <div className="max-w-6xl mx-auto space-y-6">

                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-4 sm:p-5">
                        <button
                            onClick={() => navigate("/listas")}
                            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-600 transition-colors cursor-pointer mb-5"
                        >
                            <ArrowLeft size={17} />
                            Volver a listas
                        </button>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
                                    <Store size={23} className="text-blue-600" />
                                </div>

                                <div className="min-w-0">
                                    <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">
                                        Lista de {lista.sucursal.nombre}
                                    </h1>

                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-sm text-slate-500">
                                        <span className="inline-flex items-center gap-1.5">
                                            <CalendarDays size={14} />
                                            {lista.fecha}
                                        </span>

                                        <span className="text-slate-300">•</span>

                                        <span>
                                            {lista.creada_automaticamente ? "Generada automáticamente" : "Creada manualmente"}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 sm:justify-end">
                                <span className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border ${estadoPendiente
                                    ? "bg-amber-50 text-amber-700 border-amber-200"
                                    : estadoSurtiendo
                                        ? "bg-blue-50 text-blue-700 border-blue-200"
                                        : "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    }`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${estadoPendiente
                                        ? "bg-amber-500"
                                        : estadoSurtiendo
                                            ? "bg-blue-500"
                                            : "bg-emerald-500"
                                        }`} />

                                    {estadoPendiente
                                        ? "Pendiente"
                                        : estadoSurtiendo
                                            ? "Surtiendo"
                                            : "Surtida"}
                                </span>

                                <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-50 text-slate-600 border border-slate-200">
                                    <ClipboardList size={14} />
                                    {lista.creada_automaticamente ? "Automática" : "Manual"}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <p className="text-sm font-medium text-slate-500">
                                    Productos en lista
                                </p>

                                <p className="text-2xl sm:text-3xl font-bold text-slate-800 mt-2 tabular-nums">
                                    {lista.detalle_lista?.length ?? 0}
                                </p>
                            </div>

                            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
                                <Package size={21} className="text-blue-600" />
                            </div>
                        </div>

                        <p className="text-xs text-slate-400 mt-2">
                            Productos registrados
                        </p>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <p className="text-sm font-medium text-slate-500">
                                    Estado actual
                                </p>

                                <p className={`text-lg sm:text-xl font-bold mt-2 ${estadoPendiente
                                    ? "text-amber-600"
                                    : estadoSurtiendo
                                        ? "text-blue-600"
                                        : "text-emerald-600"
                                    }`}>
                                    {estadoPendiente
                                        ? "Pendiente"
                                        : estadoSurtiendo
                                            ? "Surtiendo"
                                            : "Surtida"}
                                </p>
                            </div>

                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${estadoPendiente
                                ? "bg-amber-50"
                                : estadoSurtiendo
                                    ? "bg-blue-50"
                                    : "bg-emerald-50"
                                }`}>
                                <ClipboardList size={21} className={
                                    estadoPendiente
                                        ? "text-amber-600"
                                        : estadoSurtiendo
                                            ? "text-blue-600"
                                            : "text-emerald-600"
                                } />
                            </div>
                        </div>

                        <p className="text-xs text-slate-400 mt-2">
                            Situación de la lista
                        </p>
                    </div>
                </div>


                <div className="space-y-4">
                    <h2 className="text-xl font-bold text-gray-800">
                        Productos solicitados
                    </h2>
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                            <Search
                                size={19}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                            />

                            <input
                                type="text"
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
                                placeholder="Buscar por nombre o código de barras..."
                                className="w-full h-11 pl-11 pr-4 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 placeholder:text-slate-400 shadow-sm outline-none transition-all focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
                            />
                        </div>

                        {pendiente && (
                            <button
                                onClick={() => setMostrarModal(true)}
                                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm shadow-blue-200 transition-colors cursor-pointer"
                            >
                                <Plus size={18} />
                                Agregar producto
                            </button>
                        )}
                    </div>
                    {lista.detalle_lista?.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm px-6 py-12 text-center">
                            <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center">
                                <Package size={26} className="text-slate-400" />
                            </div>

                            <h3 className="text-base font-semibold text-slate-800 mt-4">
                                No hay productos en esta lista
                            </h3>

                            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                                Todavía no se han agregado productos a esta lista.
                            </p>

                            {pendiente && (
                                <button
                                    onClick={() => setMostrarModal(true)}
                                    className="inline-flex items-center gap-2 mt-5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                                >
                                    <Plus size={17} />
                                    Agregar producto
                                </button>
                            )}
                        </div>
                    ) : productosFiltrados.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm px-6 py-12 text-center">
                            <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center">
                                <SearchX size={26} className="text-slate-400" />
                            </div>

                            <h3 className="text-base font-semibold text-slate-800 mt-4">
                                No encontramos coincidencias
                            </h3>

                            <p className="text-sm text-slate-500 mt-1">
                                No hay productos que coincidan con "{busqueda}".
                            </p>

                            <button
                                onClick={() => setBusqueda("")}
                                className="mt-4 text-sm font-semibold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
                            >
                                Limpiar búsqueda
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-4">

                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">

                                {productosFiltrados.map((item) => (
                                    <div
                                        key={item.id}
                                        className="group bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 overflow-hidden"
                                    >
                                        <div className="p-4">
                                            {/* Información del producto */}
                                            <div className="flex items-start gap-3">
                                                <div className="w-10 h-10 shrink-0 rounded-xl bg-slate-100 flex items-center justify-center">
                                                    <Package size={20} className="text-slate-500" />
                                                </div>

                                                <div className="flex-1 min-w-0">
                                                    <h3 className="font-semibold text-[15px] text-slate-800 leading-snug wrap-break-word">
                                                        {item.producto?.nombre}
                                                    </h3>

                                                    <p className="text-xs text-slate-400 mt-1 truncate">
                                                        Código: {item.producto?.codigo_barras || "Sin código"}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Cantidad solicitada */}
                                            <div className="mt-4 flex items-center justify-between gap-3 bg-blue-50/80 border border-blue-100 rounded-xl px-4 py-3">
                                                <div>
                                                    <p className="text-xs font-medium text-blue-600">
                                                        Cantidad solicitada
                                                    </p>
                                                    <p className="text-2xl font-bold text-blue-700 tabular-nums mt-0.5">
                                                        {obtenerTextoCantidad(item)}
                                                    </p>
                                                </div>

                                                <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center border border-blue-100">
                                                    <ClipboardList size={19} className="text-blue-600" />
                                                </div>
                                            </div>
                                        </div>

                                        {/* Acciones */}
                                        {pendiente && (
                                            <div className="flex gap-2 px-4 py-3 border-t border-slate-100 bg-slate-50/70">
                                                <button
                                                    onClick={() => {
                                                        setDetalleEditar(item.id);
                                                        setMostrarModalCantidad(true);
                                                    }}
                                                    className="flex-1 inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 transition-colors cursor-pointer"
                                                >
                                                    <Pencil size={15} />
                                                    Editar
                                                </button>

                                                <button
                                                    onClick={() => {
                                                        const cantidadSurtida = Number(item.cantidad_surtida ?? 0);

                                                        setDestalleEliminar(item.id);
                                                        setNombre(item.producto.nombre);
                                                        setCantidadSurtidaEliminar(cantidadSurtida);

                                                        if (esAdmin && cantidadSurtida > 0) {
                                                            setMostrarModalEliminarAdmin(true);
                                                        } else {
                                                            setMostrarModalEliminar(true);
                                                        }
                                                    }}
                                                    className="flex-1 inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-white border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors cursor-pointer"
                                                >
                                                    <Trash2 size={15} />
                                                    Eliminar
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
            <ModalAgregarProductoLista
                open={mostrarModal}
                listaId={lista.id}
                onClose={() => setMostrarModal(false)}
                onAdded={cargarLista}
            />
            <ModalEditarCantidad
                open={mostrarModalCantidad}
                item={
                    lista.detalle_lista.find(
                        (item) => item.id === detalleEditar
                    ) ?? null
                }
                onClose={() => {
                    setMostrarModalCantidad(false);
                    setDetalleEditar(null);
                }}
                onSave={async (cantidad) => {
                    if (!detalleEditar) return;
                    const {
                        data: { user },
                    } = await supabase.auth.getUser();
                    const { error } = await supabase.rpc(
                        "actualizar_cantidad_lista",
                        {
                            p_detalle_id: detalleEditar,
                            p_cantidad: cantidad,
                            p_update_by: user?.id,
                        }
                    );
                    if (error) {
                        console.error(error);
                        throw error;
                    }
                    setMostrarModalCantidad(false);
                    setDetalleEditar(null);
                    await cargarLista();
                }}
            />

            <ModalConfirmarEliminar
                open={mostrarModalEliminar}
                nombre={nombre}
                onClose={() => {
                    setMostrarModalEliminar(false);
                    setDestalleEliminar(null);
                }}
                onConfirm={confirmarEliminacion}
            />
            {mostrarModalEliminarAdmin && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
                        <div className="p-5">
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50">
                                    <AlertTriangle size={22} className="text-red-600" />
                                </div>

                                <div>
                                    <h2 className="text-lg font-bold text-slate-800">
                                        Eliminar producto con surtido
                                    </h2>
                                    <p className="text-xs text-slate-500">
                                        Confirmación especial de administrador
                                    </p>
                                </div>
                            </div>

                            <div className="mt-5">
                                <p className="text-sm text-slate-600">
                                    Estás a punto de eliminar permanentemente este producto
                                    de la lista:
                                </p>

                                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                                    <p className="font-semibold text-slate-800">
                                        {nombre}
                                    </p>

                                    <div className="mt-3 grid grid-cols-2 gap-3">
                                        <div>
                                            <p className="text-xs text-slate-500">
                                                Cantidad solicitada
                                            </p>
                                            <p className="mt-1 text-lg font-bold text-slate-800">
                                                {lista.detalle_lista.find(
                                                    (item) => item.id === detalleEliminar
                                                )?.cantidad ?? 0}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-slate-500">
                                                Cantidad surtida
                                            </p>
                                            <p className="mt-1 text-lg font-bold text-red-600">
                                                {cantidadSurtidaEliminar}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-4 rounded-lg border border-red-100 bg-red-50 p-3">
                                    <p className="text-xs leading-relaxed text-red-700">
                                        Este producto ya tiene unidades surtidas. Al continuar,
                                        se eliminará de la lista. Esta acción no se puede deshacer.
                                    </p>
                                </div>
                            </div>

                            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMostrarModalEliminarAdmin(false);
                                        setDestalleEliminar(null);
                                    }}
                                    disabled={procesandoEliminacion}
                                    className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    Cancelar
                                </button>

                                <button
                                    type="button"
                                    onClick={() => void confirmarEliminacion()}
                                    disabled={procesandoEliminacion}
                                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {procesandoEliminacion ? (
                                        <>
                                            <LoaderCircle size={17} className="animate-spin" />
                                            Eliminando...
                                        </>
                                    ) : (
                                        <>
                                            <Trash2 size={17} />
                                            Eliminar definitivamente
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}