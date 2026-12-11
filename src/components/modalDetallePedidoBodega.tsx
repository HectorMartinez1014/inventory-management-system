import { useEffect, useMemo, useState } from "react"
import { AlertCircle, CheckCircle2, ClipboardList, Clock3, Loader2, Package, Truck, X, AlertTriangle } from "lucide-react"
import toast from "react-hot-toast"
import { supabase } from "../lib/supabase"
import type { PedidoBodega } from "../types";
import ModalEditarPedidoBodega from "./modalEditarPedidoBodega";
import { useModalEscape } from "../hooks/useModalEscape";
import { useModalScroll } from "../hooks/useModalScroll";

type Props = {
    open: boolean;
    pedidoId: number | null;
    onClose: () => void;
    onUpdate: () => void;
}

const estadoConfig = {
    pendiente: {
        label: "Pendiente",
        icon: Clock3,
        className: "bg-amber-50 text-amber-700 border-amber-200"
    },
    surtiendo: {
        label: "Surtiendo",
        icon: Truck,
        className: "bg-blue-50 text-blue-700 border-blue-200"
    },
    parcial: {
        label: "Parcial",
        icon: AlertCircle,
        className: "bg-orange-50 text-orange-700 border-orange-200"
    },
    surtido: {
        label: "Surtido",
        icon: CheckCircle2,
        className: "bg-emerald-50 text-emerald-700 border-emerald-200"
    },
    cancelado: {
        label: "Cancelado",
        icon: AlertCircle,
        className: "bg-slate-50 text-slate-700 border-slate-200"
    },
} as const;

export default function ModalDetallePedidoBodega ({open, pedidoId, onClose, onUpdate}: Props) {
    const [visible, setVisible] = useState(false);
    const [pedido, setPedido] = useState<PedidoBodega | null>(null);
    const [cargando, setCargando] = useState(false);
    const [procesando, setProcesando] = useState(false);
    const [cantidades, setCantidades] = useState<Record<number, number>>({});
    const [advertenciaStock, setAdvertenciaStock] = useState<{producto: string; disponible: number; solicitado:number; resultado:number;} | null>(null); 
    const [confirmandoCancelacion, setConfirmandoCancelacion] = useState(false);
    const [editarPedido, setEditarPedido] = useState(false);

    useEffect(() => {
        if (open && pedidoId !== null) {
            requestAnimationFrame(() => {
                setVisible(true);
            });
            cargarPedido(pedidoId);
        } else {
            setVisible(false);
            setPedido(null);
            setCantidades({});
        }
    }, [open, pedidoId]);

    const cargarPedido = async (id: number) => {
        setCargando(true);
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
            .eq("id", id)
            .single();

        if (error) {
            console.error(error);
            toast.error("No fue posible cargar el pedido.");
            setPedido(null);
            setCargando(false);
            return;
        }
        const pedidoCargado = data as unknown as PedidoBodega;

        setPedido(pedidoCargado);

        const cantidadesIniciales: Record<number, number> = {};

        pedidoCargado.detalle_pedido_bodega.forEach(
            (detalle) => {
                cantidadesIniciales[detalle.id] = 
                    Number(detalle.cantidad_surtida ?? 0);
            }
        );
        setCantidades(cantidadesIniciales);

        setCargando(false);
    };

    const cerralModal = () => {
        if (procesando) {
            return;
        }

        setVisible(false);

        setTimeout(() => {
            onClose();
        }, 300);
    };

    const iniciarSurtido = async () => {
        if (!pedido) {
            return;
        }
        setProcesando(true);

        try {
            const { error } = await supabase.rpc(
                "iniciar_surtido_pedido_bodega",
                {
                    p_pedido_id: pedido?.id,
                }
            );
            if (error) {
                throw error;
            }
            toast.success("El pedido está listo para surtirse.");
            await cargarPedido(pedido.id);
            onUpdate();
        } catch (error) {
            console.error(error);
            toast.error(error instanceof Error ? error.message : "No fue posible iniciar el surtido.");
        } finally {
            setProcesando(false);
        }
    };

    const cambiarCantidad = (detalleId: number, cantidad: number, maximo: number) => {
        if (!Number.isFinite(cantidad)) {
            cantidad = 0;
        }
        cantidad = Math.max(
            0, Math.min(cantidad, maximo)
        );
        setCantidades((actuales) => ({
            ...actuales,
            [detalleId]: cantidad,
        }));
    };

    const totalSolicitado = useMemo(() => {
        if (!pedido) {
            return 0;
        }
        return pedido.detalle_pedido_bodega.reduce(
            (total, detalle) => 
                total + 
                Number(detalle.cantidad_solicitada),
            0
        );
    }, [pedido]);

    const totalSurtido = useMemo(() => {
        if (!pedido) {
            return 0;
        }
        return pedido.detalle_pedido_bodega.reduce(
            (total, detalle) => 
                total +
                Number(
                    cantidades[detalle.id] ?? 0
                ),
            0
        );
    }, [pedido, cantidades]);

    const progreso = useMemo(() => {
        if (totalSolicitado <= 0) {
            return 0;
        }
        return Math.min(
            100,
            Math.round(
                (totalSurtido / totalSolicitado) * 100
            )
        );
    }, [totalSolicitado, totalSurtido]);
    
    const confirmarSurtido = async (
        permitirStockNegativo = false
    ) => {
        if (!pedido) {
            return;
        }

        if (totalSurtido <= 0) {
            toast.error(
                "Debes surtir al menos un producto."
            );
            return;
        }

        setProcesando(true);

        try {
            const {
                data: { user },
                error: authError,
            } = await supabase.auth.getUser();

            if (authError) {
                throw authError;
            }

            if (!user) {
                throw new Error(
                    "No se pudo identificar al usuario."
                );
            }

            const detallesRPC =
                pedido.detalle_pedido_bodega.map(
                    (detalle) => ({
                        detalle_id: detalle.id,
                        cantidad_surtida:
                            cantidades[detalle.id] ?? 0,
                    })
                );

            const { error } = await supabase.rpc(
                "confirmar_surtido_pedido_bodega",
                {
                    p_pedido_id: pedido.id,
                    p_usuario_id: user.id,
                    p_detalles: detallesRPC,
                    p_permitir_stock_negativo:
                        permitirStockNegativo,
                }
            );

            if (error) {

                if (
                    error.message.startsWith(
                        "STOCK_INSUFICIENTE:"
                    )
                ) {
                    const partes =
                        error.message.split("|");

                    const producto =
                        partes[0].replace(
                            "STOCK_INSUFICIENTE: ",
                            ""
                        );

                    const disponible = Number(
                        partes[1]?.replace(
                            "Disponible: ",
                            ""
                        )
                    );

                    const solicitado = Number(
                        partes[2]?.replace(
                            "Solicitado: ",
                            ""
                        )
                    );

                    const resultado = Number(
                        partes[3]?.replace(
                            "Resultado: ",
                            ""
                        )
                    );

                    setAdvertenciaStock({
                        producto,
                        disponible,
                        solicitado,
                        resultado,
                    });

                    return;
                }

                throw error;
            }

            toast.success(
                "Pedido surtido correctamente."
            );

            onUpdate();

            setVisible(false);

            setTimeout(() => {
                onClose();
            }, 300);

        } catch (error) {
            console.error(error);

            toast.error(
                error instanceof Error
                    ? error.message
                    : "No fue posible confirmar el surtido."
            );
        } finally {
            setProcesando(false);
        }
    };

    const cancelarPedido = async () => {
        if (!pedido) return;
        setProcesando(true);

        try {
            const { error } = await supabase.rpc(
                "cancelar_pedido_bodega",
                {
                    p_pedido_id: pedido.id,
                }
            );
            if (error) {
                throw error;
            }
            toast.success("Pedido cancelado correctamente");
            setConfirmandoCancelacion(false);
            onUpdate();
            setVisible(false);
            setTimeout(() => {
                onClose();
            }, 300);
        } catch (error) {
            console.error(error)
            toast.error(error instanceof Error ? error.message : "No fue posible cancelar el pedido.");
        } finally {
            setProcesando(false);
        }
    }
    const cerrarModalActivo = () => {
        // Primero: advertencia de stock
        if (advertenciaStock) {
            setAdvertenciaStock(null);
            return;
        }

        // Segundo: confirmación de cancelación
        if (confirmandoCancelacion) {
            setConfirmandoCancelacion(false);
            return;
        }

        // Si está abierto el editor, el hijo se encarga de Escape
        if (editarPedido) {
            return;
        }

        // Finalmente: cerrar el detalle del pedido
        cerralModal();
    };
    useModalEscape(
        open && pedidoId !== null,
        cerrarModalActivo,
        procesando || editarPedido
    );
    useModalScroll(open && pedidoId !== null);

    if (!open || pedidoId === null) {
        return null;
    }

    return (
        <>
        <div className={`fixed inset-0 z-50 flex items-end justify-center p-0 transition-colors duration-300 sm:items-center sm:p-4 ${visible ? "bg-black/40" : "bg-black/0"}`}>
            <div className={`flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl transition-all duration-300 ease-out sm:rounded-3xl ${visible ? "translate-y-0 opacity-100 sm:scale-100" : "translate-y-full opacity-100 sm:translate-y-0 sm:scale-95 sm:opacity-0"}`}>
                <div className="flex justify-center pt-3 sm:hidden">
                    <div className="h-1.5 w-12 rounded-full bg-slate-300"/>
                </div>

                <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
                    {pedido ? (
                        <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                                <ClipboardList size={20}/>
                            </div>
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="font-bold text-slate-900">
                                        Pedido #{pedido.id}
                                    </h2>
                                    {(() => {
                                        const config = estadoConfig[pedido.estado];
                                        const IconoEstado = config.icon;
                                        return (
                                            <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${config.className}`}>
                                                <IconoEstado size={13}/>
                                                {config.label}
                                            </span>
                                        );
                                    })()}
                                </div>
                                <p className="mt-1 text-xs text-slate-500">
                                    {pedido.sucursal?.nombre ?? "Sucursal desconocida"}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="h-10"/>
                    )}
                    <button
                        type="button"
                        onClick={cerralModal}
                        disabled={procesando}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                        <X size={20}/>
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto p-5">
                    {cargando || !pedido ? (
                        <div className="flex min-h-60 items-center justify-center">
                            <div className="text-center">
                                <Loader2 size={30} className="mx-auto animate-spin text-blue-600"/>
                                <p className="mt-3 text-sm text-slate-500">
                                    Cargando pedido...
                                </p>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-3 gap-2 sm:gap-3">
                                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
                                    <div className="flex items-center gap-1.5 text-slate-500">
                                        <Package size={15}/>
                                        <p className="text-xs font-medium">Productos</p>
                                    </div>
                                    <p className="mt-2 text-xl font-bold text-slate-900">
                                        {pedido.detalle_pedido_bodega.length}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
                                    <div className="flex items-center gap-1.5 text-slate-500">
                                        <ClipboardList size={15}/>
                                        <p className="text-xs font-medium">Solicitado</p>
                                    </div>
                                    <p className="mt-2 text-xl font-bold text-slate-900">
                                        {totalSolicitado}
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-3">
                                    <div className="flex items-center gap-1.5 text-blue-600">
                                        <CheckCircle2 size={15}/>
                                        <p className="text-xs font-medium">Surtido</p>
                                    </div>
                                    <p className="mt-2 text-xl font-bold text-blue-700">
                                        {totalSurtido}
                                    </p>
                                </div>
                            </div>
                            <div className="mt-5 rounded-2xl border border-slate-200 p-4">
                                <div className="mb-2 flex items-center justify-between">
                                    <span className="text-sm font-medium text-slate-600">
                                        Progreso
                                    </span>
                                    <span className="text-sm font-bold text-slate-900">
                                        {progreso}%
                                    </span>
                                </div>
                                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                    <div className="h-full rounded-full bg-blue-600 transition-all duration-300"
                                    style={{width: `${progreso}%`,}}/>
                                </div>
                                <p className="mt-2 text-xs text-slate-500">
                                    {totalSurtido} de {" "}
                                    {totalSolicitado} unidades surtidas
                                </p>
                            </div>
                            <div className="mt-6">
                                <h3 className="mb-3 text-sm font-semibold text-slate-800">
                                    Productos
                                </h3>
                                <div className="space-y-2">
                                    {pedido.detalle_pedido_bodega.map(
                                        (detalle) => {
                                            const cantidad = cantidades[detalle.id] ?? 0;
                                            const puedeEditar = pedido.estado === "surtiendo";

                                            return (
                                                <div
                                                    key={detalle.id}
                                                    className="rounded-2xl border border-slate-200 bg-white p-3 transition-colors hover:border-slate-300"
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                                                            <Package size={18}/>
                                                        </div>

                                                        <div className="min-w-0 flex-1">
                                                            <p className="text-sm font-semibold text-slate-800">
                                                                {detalle.producto?.nombre ?? "Producto desconocido"}
                                                            </p>

                                                            <p className="mt-1 text-xs text-slate-500">
                                                                Solicitado:{" "}
                                                                <span className="font-semibold text-slate-700">
                                                                    {detalle.cantidad_solicitada}
                                                                </span>
                                                                {" "}·{" "}
                                                                {detalle.producto?.unidad_stock ?? ""}
                                                                {(detalle.cantidad_solicitada !== 1 && detalle.producto?.unidad_stock !== "kg")
                                                                    ? "s"
                                                                    : ""}
                                                            </p>
                                                        </div>

                                                        {puedeEditar ? (
                                                            <div className="shrink-0">
                                                                <label className="mb-1 block text-right text-[10px] font-medium uppercase tracking-wide text-slate-400">
                                                                    Surtir
                                                                </label>

                                                                <input
                                                                    type="number"
                                                                    min="0"
                                                                    max={detalle.cantidad_solicitada}
                                                                    step="any"
                                                                    value={cantidad}
                                                                    onFocus={(e) => e.target.select()}
                                                                    onChange={(e) =>
                                                                        cambiarCantidad(
                                                                            detalle.id,
                                                                            Number(e.target.value),
                                                                            Number(detalle.cantidad_solicitada)
                                                                        )
                                                                    }
                                                                    className="w-24 rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-sm font-bold text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                                                />
                                                            </div>
                                                        ) : (
                                                            <div className="shrink-0 text-right">
                                                                <p className="text-lg font-bold text-slate-800">
                                                                    {detalle.cantidad_surtida}
                                                                </p>
                                                                <p className="text-xs text-slate-500">
                                                                    surtidos
                                                                </p>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {puedeEditar && cantidad < Number(detalle.cantidad_solicitada) && (
                                                        <div className="mt-3 flex items-center gap-2 rounded-xl bg-orange-50 px-3 py-2 text-xs text-orange-700">
                                                            <AlertCircle size={14} className="shrink-0"/>
                                                            <span>
                                                                Se surtirán <strong>{cantidad}</strong> de{" "}
                                                                <strong>{detalle.cantidad_solicitada}</strong> unidades
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            )
                                        }
                                    )}
                                </div>
                            </div>
                            {pedido.observaciones && (
                                <div className="mt-5 rounded-2xl bg-slate-50 p-4">
                                    <p className="text-xs font-medium text-slate-500">
                                        Observaciones
                                    </p>
                                    <p className="mt-1 text-sm text-slate-700">
                                        {pedido.observaciones}
                                    </p>
                                </div>
                            )}
                        </>
                    )}
                </div>
                {pedido && (
                    <div className="border-t border-slate-200 bg-white p-4">
                        {pedido.estado === "pendiente" && (
                            <div className="space-y-2">
                                <button
                                    type="button"
                                    onClick={() => setEditarPedido(true)}
                                    disabled={procesando}
                                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                >
                                    <ClipboardList size={18}/>
                                    Editar pedido
                                </button>

                                <button
                                    type="button"
                                    onClick={iniciarSurtido}
                                    disabled={procesando}
                                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                >
                                    {procesando ? (
                                        <>
                                            <Loader2 size={18} className="animate-spin"/>
                                            Iniciando...
                                        </>
                                    ) : (
                                        <>
                                            <Truck size={18}/>
                                            Iniciar surtido
                                        </>
                                    )}
                                </button>
                            </div>
                        )}

                        {pedido.estado === "surtiendo" && (
                            <button
                                type="button"
                                onClick={() => confirmarSurtido()}
                                disabled={procesando || totalSurtido <= 0}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                            >
                                {procesando ? (
                                    <>
                                        <Loader2 size={18} className="animate-spin"/>
                                        Confirmando...
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 size={18}/>
                                        Confirmar surtido
                                    </>
                                )}
                            </button>
                        )}

                        {(pedido.estado === "parcial" ||
                            pedido.estado === "surtido" ||
                            pedido.estado === "cancelado") && (
                            <button
                                type="button"
                                onClick={cerralModal}
                                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
                            >
                                Cerrar
                            </button>
                        )}

                        {(pedido.estado === "pendiente" ||
                            pedido.estado === "surtiendo") && (
                            <button
                                type="button"
                                onClick={() => setConfirmandoCancelacion(true)}
                                disabled={procesando}
                                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                            >
                                <X size={17}/>
                                Cancelar pedido
                            </button>
                        )}
                    </div>
                )}
            </div>
            {advertenciaStock && (
            <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4">
                <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">

                    <div className="flex items-start gap-4">

                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
                            <AlertTriangle size={22} />
                        </div>

                        <div className="min-w-0">
                            <h3 className="text-lg font-bold text-slate-900">
                                Stock insuficiente
                            </h3>

                            <p className="mt-1 text-sm text-slate-500">
                                El sistema no tiene suficiente
                                stock registrado para este producto.
                            </p>
                        </div>

                    </div>

                    <div className="mt-5 rounded-2xl bg-amber-50 p-4">

                        <p className="font-semibold text-slate-800">
                            {advertenciaStock.producto}
                        </p>

                        <div className="mt-3 grid grid-cols-3 gap-3">

                            <div>
                                <p className="text-xs text-slate-500">
                                    Registrado
                                </p>

                                <p className="mt-1 text-lg font-bold text-slate-800">
                                    {advertenciaStock.disponible}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-slate-500">
                                    A surtir
                                </p>

                                <p className="mt-1 text-lg font-bold text-slate-800">
                                    {advertenciaStock.solicitado}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-slate-500">
                                    Resultado
                                </p>

                                <p className="mt-1 text-lg font-bold text-red-600">
                                    {advertenciaStock.resultado}
                                </p>
                            </div>

                        </div>

                    </div>

                    <div className="mt-4 rounded-2xl bg-slate-50 p-4">

                        <p className="text-sm leading-6 text-slate-600">
                            Es posible que exista producto físicamente
                            que todavía no se haya registrado en el
                            sistema.
                        </p>

                        <p className="mt-2 text-sm font-medium leading-6 text-slate-700">
                            Si continúas, la salida será registrada y
                            el inventario podrá quedar negativo hasta
                            que se registre una entrada.
                        </p>

                    </div>

                    <div className="mt-6 flex gap-3">

                        <button
                            type="button"
                            onClick={() =>
                                setAdvertenciaStock(null)
                            }
                            disabled={procesando}
                            className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                        >
                            Cancelar
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setAdvertenciaStock(null);
                                confirmarSurtido(true);
                            }}
                            disabled={procesando}
                            className="flex-1 rounded-xl bg-amber-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
                        >
                            Surtir de todos modos
                        </button>
                    </div>

                </div>
            </div>
        )}
        {confirmandoCancelacion && (
            <div className="fixed inset-0 z-70 flex items-center justify-center bg-black/50 p-4">
                <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
                    <div className="flex items-start gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600">
                            <AlertTriangle size={22}/>
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-lg font-bold text-slate-900">
                                ¿Cancelar pedido?
                            </h3>
                            <p className="mt-1 text-sm leading-6 text-slate-500">
                                El pedido quedará marcado como cancelado y no se realizarán movimientos de inventario.
                            </p>
                        </div>
                    </div>
                    <div className="mt-5 rounded-2xl bg-slate-50 p-4">
                        <p className="text-sm text-slate-500">
                            Pedido
                        </p>
                        <p className="mt-1 text-lg font-bold text-slate-800">
                            #{pedido?.id}
                        </p>
                        {pedido?.sucursal && (
                            <p className="mt-1 text-sm text-slate-500">
                                {pedido.sucursal.nombre}
                            </p>
                        )}
                    </div>
                    <div className="mt-6 flex gap-3">
                        <button
                            type="button"
                            onClick={() => setConfirmandoCancelacion(false)}
                            disabled={procesando}
                            className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                        >
                            Volver
                        </button>
                        <button
                            type="button"
                            onClick={cancelarPedido}
                            disabled={procesando}
                            className="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                        >
                            {procesando ? (
                                <span className="flex items-center justify-center gap-2">
                                    <Loader2 size={16} className="animate-spin"/>
                                    Cancelando...
                                </span>
                            ) : (
                                "Si, cancelar"
                            )}
                        </button>
                    </div>
                </div>
            </div>
        )}
        </div>
        <ModalEditarPedidoBodega
            open={editarPedido}
            pedido={pedido}
            onClose={() => setEditarPedido(false)}
            onUpdate={async () => {
                if (pedido) {
                    await cargarPedido(pedido.id);
                }
                onUpdate();
            }}
        />
        </>
    );
}