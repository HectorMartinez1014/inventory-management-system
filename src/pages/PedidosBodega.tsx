import { AlertCircle, CheckCircle2, ClipboardList, Clock3, Package, Plus, Truck } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import type { PedidoBodega } from "../types"
import { supabase } from "../lib/supabase";
import ModalNuevoPedidoBodega from "../components/modalNuevoPedidoBodega";
import ModalDetallePedidoBodega from "../components/modalDetallePedidoBodega";

type Filtro = 
    | "todas"
    | "pendiente"
    | "surtiendo"
    | "parcial"
    | "surtido";

const estadoConfig = {
    pendiente: {
        label: "Pendiente",
        icon: Clock3,
        className: "bg-amber-50 text-amber-700 border-amber-200",
    },
    surtiendo: {
        label: "Surtiendo",
        icon: Truck,
        className: "bg-blue-50 text-blue-700 border-blue-200",
    },
    parcial: {
        label: "Parcial",
        icon: AlertCircle,
        className: "bg-orange-50 text-orange-700 border-orange-200",
    },
    surtido: {
        label: "Surtido",
        icon: CheckCircle2,
        className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    cancelado: {
        label: "Cancelado",
        icon: AlertCircle,
        className: "bg-slate-50 text-slate-700 border-slate-200",
    },
} as const;

export default function PedidosBodega () {
    const [pedidos, setPedidos] = useState<PedidoBodega[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filtro, setFiltro] = useState<Filtro>("todas");
    const [modalNuevoPedido, setModalNuevoPedido] = useState(false);
    const [pedidoSeleccionado, setPedidoSeleccionado] = useState<number | null>(null);

    const obtenerPedidos = async () => {
        try {
            setError(null);

            const { data, error } = await supabase
                .from("pedidos_bodega")
                .select(`
                    id,
                    sucursal_id,
                    usuario_id,
                    estado,
                    observaciones,
                    created_at,
                    surtido_iniciado_en,
                    surtido_iniciado_por,
                    completado_en,
                    completado_por,
                    sucursal:sucursales!pedidos_bodega_sucursal_id_fkey(
                        nombre
                    ),
                    detalle_pedido_bodega(
                        id,
                        producto_id,
                        cantidad_solicitada,
                        cantidad_surtida,
                        observaciones,
                        producto:productos!detalle_pedido_bodega_producto_id_fkey(
                            nombre,
                            codigo_barras,
                            unidad_stock
                        )
                    )
                `)
                .order("id", { ascending: false });

            if (error) throw error;
            setPedidos((data ?? []) as unknown as PedidoBodega[]);
        } catch (err) {
            console.error(err);
            setError("No fue posible cargar los pedidos de bodega.");
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        obtenerPedidos();

        const channel = supabase
            .channel("pedidos-bodega-lista")
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "pedidos_bodega",
                },
                () => {
                    obtenerPedidos();
                }
            )
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "detalle_pedido_bodega",
                },
                () => {
                    obtenerPedidos();
                }
            )
            .subscribe();
        return () => {
            supabase.removeChannel(channel)
        };
    }, []);

    const pedidosFiltrados = useMemo(() => {
        if (filtro === "todas") {
            return pedidos;
        }
        return pedidos.filter((pedido) => pedido.estado === filtro);
    }, [pedidos, filtro]);

    const resumen = useMemo(() => {
        return {
            pendientes: pedidos.filter((p) => p.estado === "pendiente").length,
            surtiendo: pedidos.filter((p) => p.estado === "surtiendo").length,
            parciales: pedidos.filter((p) => p.estado === "parcial").length,
            surtidos: pedidos.filter((p) => p.estado === "surtido").length,
        };
    }, [pedidos]);

    const calcularProgreso = (pedido: PedidoBodega) => {
        const totalSolicitado = pedido.detalle_pedido_bodega.reduce(
        (total, detalle) => total + Number(detalle.cantidad_solicitada),
        0   
        );

        const totalSurtido = pedido.detalle_pedido_bodega.reduce(
        (total, detalle) => total + Number(detalle.cantidad_surtida),
        0
        );

        if (totalSolicitado === 0) {
        return 0;
        }

        return Math.min(
        100,
        Math.round((totalSurtido / totalSolicitado) * 100)
        );
    };

    const contarProductos = (pedido: PedidoBodega) => {
        return pedido.detalle_pedido_bodega.length;
    };

    const formatearFecha = (fecha: string) => {
        return new Intl.DateTimeFormat("es-MX", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        }).format(new Date(fecha));
    };

    return (
        <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 shrink-0">
                                <ClipboardList size={22}/>
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-slate-900">
                                    Pedidos de bodega
                                </h1>
                                <p className="text-sm text-slate-500">
                                    Solicitudes extraordinarias de las sucursales
                                </p>
                            </div>
                    </div>
                    <button 
                                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98] sm:w-auto"
                                type="button"
                                onClick={() => setModalNuevoPedido(true)}
                            >
                                <Plus size={18}/> Nuevo pedido
                            </button>
                </div>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <ResumenCard
                        label="Pendientes"
                        value={resumen.pendientes}
                        icon={<Clock3 size={20}/>}
                        className="text-amber-600 bg-amber-50"
                    />
                    <ResumenCard
                        label="Surtiendo"
                        value={resumen.surtiendo}
                        icon={<Truck size={20}/>}
                        className="text-blue-600 bg-blue-50"
                    />
                    <ResumenCard
                        label="Parciales"
                        value={resumen.parciales}
                        icon={<AlertCircle size={20}/>}
                        className="text-orange-600 bg-orange-50"
                    />
                    <ResumenCard
                        label="Surtidos"
                        value={resumen.surtidos}
                        icon={<CheckCircle2 size={20}/>}
                        className="text-emerald-600 bg-emerald-50"
                    />
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                    <FiltroButton
                        activo={filtro === "todas"}
                        onClick={() => setFiltro("todas")}
                    >
                        Todas
                    </FiltroButton>
                    <FiltroButton
                        activo={filtro === "pendiente"}
                        onClick={() => setFiltro("pendiente")}
                    >
                        Pendientes
                    </FiltroButton>
                    <FiltroButton
                        activo={filtro === "surtiendo"}
                        onClick={() => setFiltro("surtiendo")}
                    >
                        Surtiendo
                    </FiltroButton>
                    <FiltroButton
                        activo={filtro === "parcial"}
                        onClick={() => setFiltro("parcial")}
                    >
                        Parciales
                    </FiltroButton>
                    <FiltroButton
                        activo={filtro === "surtido"}
                        onClick={() => setFiltro("surtido")}
                    >
                        Surtidos
                    </FiltroButton>
                </div>
                {cargando ? (
                    <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
                        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600"/>
                        <p className="mt-4 text-sm text-slate-500">
                            Cargando pedidos...
                        </p>        
                    </div>
                ) : error ? (
                    <div className="rounded-3xl border border-red-200 bg-red-50 p-5 text-center">
                        <AlertCircle className="mx-auto text-red-500" size={28}/>
                        <p className="mt-2 font-medium text-red-700">
                            {error}
                        </p>
                        <button className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 cursor-pointer" onClick={obtenerPedidos}>
                            Reintentar
                        </button>
                    </div>
                ) : pedidosFiltrados.length === 0 ? (
                    <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
                        <ClipboardList size={40} className="mx-auto text-slate-300"/>
                        <h3 className="mt-4 font-semibold text-slate-700">
                            No hay pedidos
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                            No existen pedidos que coinciden con este filtro.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-4 lg:grid-cols-2">
                        {pedidosFiltrados.map((pedido) => {
                            const config = estadoConfig[pedido.estado];
                            const IconoEstado = config.icon;
                            const progreso = calcularProgreso(pedido);
                            const productos = contarProductos(pedido);

                            return (
                                <div
                                    key={pedido.id}
                                    className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-lg font-bold text-slate-900">
                                                    Pedido #{pedido.id}
                                                </span>
                                                <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${config.className}`}>
                                                    <IconoEstado size={13}/>
                                                    {config.label}
                                                </span>
                                            </div>
                                            <p className="mt-1 text-sm text-slate-500">
                                                {pedido.sucursal?.nombre ?? "Sucursal desconocida"}
                                            </p>
                                        </div>
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                                            <Package size={19}/>
                                        </div>
                                    </div>
                                    <div className="mt-5 grid grid-cols-2 gap-3">
                                        <div className="rounded-2xl bg-slate-50 p-3">
                                            <p className="text-xs text-slate-500">
                                                Productos
                                            </p>
                                            <p className="mt-1 font-semibold text-slate-800">
                                                {productos}
                                            </p>
                                        </div>
                                        <div className="rounded-2xl bg-slate-50 p-3">   
                                            <p className="text-xs text-slate-500">
                                                Creado
                                            </p>
                                            <p className="mt-1 text-sm font-semibold text-slate-600">
                                                {formatearFecha(pedido.created_at)}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mt-5">
                                        <div className="mb-2 flex items-center justify-between">
                                            <span className="text-sm font-medium text-slate-600">
                                                Progreso
                                            </span>
                                            <span className="text-sm font-semibold text-slate-900">
                                                {progreso}%
                                            </span>
                                        </div>
                                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                            <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${progreso}%` }}/>
                                        </div>
                                    </div>
                                    {pedido.observaciones && (
                                        <div className="mt-5 rounded-2xl bg-slate-50 p-3">
                                            <p className="text-xs font-medium text-slate-500">
                                                Observaciones
                                            </p>
                                            <p className="mt-1 text-sm text-slate-700">
                                                {pedido.observaciones}
                                            </p>
                                        </div>
                                    )}
                                    <div className="mt-5 flex justify-end">
                                        <button
                                            type="button"
                                            onClick={() => setPedidoSeleccionado(pedido.id)}
                                            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                                        >
                                            Ver pedido
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
            <ModalNuevoPedidoBodega
                open={modalNuevoPedido}
                onClose={() => setModalNuevoPedido(false)}
                onCreate={obtenerPedidos}
            />
            <ModalDetallePedidoBodega
                open={pedidoSeleccionado !== null}
                pedidoId={pedidoSeleccionado}
                onClose={() => setPedidoSeleccionado(null)}
                onUpdate={obtenerPedidos}
            /> 
        </div>
    );
}

type ResumenCardProps = {
    label: string;
    value: number;
    icon: React.ReactNode;
    className: string;
}

function ResumenCard({label, value, icon, className}: ResumenCardProps) {
    return (
        <div className="rounded-3xl border border-slate-200 bg-white p-4">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${className}`}>
                {icon}
            </div>
            <p className="mt-3 text-sm text-slate-500">
                {label}
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
                {value}
            </p>
        </div>
    );
};

type FiltroButtonProps = {
    activo: boolean;
    onClick: () => void;
    children: React.ReactNode;
};

function FiltroButton({ activo, onClick, children }: FiltroButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`shrink-0 rounded-xl px-4 py-2 text-sm font-medium transition cursor-pointer ${
                activo
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
        >
            {children}
        </button>
    );
}