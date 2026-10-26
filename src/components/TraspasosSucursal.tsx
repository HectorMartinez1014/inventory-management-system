
import { useCallback, useEffect, useState } from "react";
import {
    ArrowDownLeft,
    ArrowLeftRight,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Clock3,
    LoaderCircle,
    Package,
    RefreshCw,
    Store,
    X,
} from "lucide-react";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";

type ProductoTraspaso = {
    producto_id: number;
    nombre: string;
    cantidad_enviada: number;
    cantidad_recibida: number | null;
    observaciones: string | null;
};

type Traspaso = {
    id: number;
    sucursal_origen_id: number;
    sucursal_origen: string;
    sucursal_destino_id: number;
    sucursal_destino: string;
    usuario_envia: string;
    usuario_recibe: string | null;
    estado: string;
    observaciones: string | null;
    creado_en: string;
    recibido_en: string | null;
    productos: ProductoTraspaso[];
};

type Props = {
    refreshKey?: number;
};

const estados: Record<string, string> = {
    enviado: "Pendiente de recepción",
    recibido: "Recibido",
    recibido_con_diferencia: "Con diferencias",
    cancelado: "Cancelado",
};

export default function TraspasosSucursal({
    refreshKey = 0,
}: Props) {
    const [traspasos, setTraspasos] = useState<Traspaso[]>([]);
    const [loading, setLoading] = useState(true);
    const [filtro, setFiltro] = useState("todos");
    const [expandido, setExpandido] = useState<number | null>(null);
    const [recibiendo, setRecibiendo] = useState<number | null>(null);
    const [cantidades, setCantidades] = useState<Record<number, string>>({});
    const [observacionesRecepcion, setObservacionesRecepcion] =
        useState<Record<number, string>>({});
    const [procesando, setProcesando] = useState(false);
    const [traspasoACancelar, setTraspasoACancelar] = useState<Traspaso | null>(null);

    const obtenerTraspasos = useCallback(async () => {
        setLoading(true);

        try {
            const { data, error } = await supabase.rpc(
                "listar_traspasos_sucursal"
            );

            if (error) {
                console.error("Error al consultar traspasos:", error);
                toast.error("No se pudieron cargar los traspasos");
                return;
            }

            setTraspasos((data ?? []) as Traspaso[]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void obtenerTraspasos();
    }, [obtenerTraspasos, refreshKey]);

    const cancelarTraspaso = async (id: number) => {
        setProcesando(true);

        try {
            const { error } = await supabase.rpc(
                "cancelar_traspaso_sucursal",
                { p_traspaso_id: id }
            );

            if (error) {
                console.error(error);
                toast.error(error.message || "No se pudo cancelar el traspaso");
                return;
            }

            toast.success("Traspaso cancelado");
            setTraspasoACancelar(null);
            await obtenerTraspasos();
        } finally {
            setProcesando(false);
        }
    };

    const iniciarRecepcion = (traspaso: Traspaso) => {
        setRecibiendo(traspaso.id);

        const iniciales: Record<number, string> = {};
        const observaciones: Record<number, string> = {};

        for (const producto of traspaso.productos ?? []) {
            iniciales[producto.producto_id] = String(
                producto.cantidad_enviada
            );
            observaciones[producto.producto_id] =
                producto.observaciones ?? "";
        }

        setCantidades(iniciales);
        setObservacionesRecepcion(observaciones);
        setExpandido(traspaso.id);
    };

    const cancelarCaptura = () => {
        setRecibiendo(null);
        setCantidades({});
        setObservacionesRecepcion({});
    };

    const confirmarRecepcion = async (traspaso: Traspaso) => {
        const productosRecibidos = (traspaso.productos ?? []).map((producto) => ({
            producto_id: producto.producto_id,
            cantidad_recibida: Number(cantidades[producto.producto_id]),
            observaciones:
                observacionesRecepcion[producto.producto_id]?.trim() || null,
        }));

        const cantidadesInvalidas = productosRecibidos.some(
            (producto) =>
                !Number.isFinite(producto.cantidad_recibida) ||
                producto.cantidad_recibida < 0 ||
                cantidades[producto.producto_id] === ""
        );

        if (cantidadesInvalidas) {
            toast.error("Verifica las cantidades recibidas");
            return;
        }

        setProcesando(true);

        try {
            const { error } = await supabase.rpc(
                "confirmar_recepcion_traspaso",
                {
                    p_traspaso: traspaso.id,
                    p_productos_recibidos: productosRecibidos,
                }
            );

            if (error) {
                console.error(error);
                toast.error(
                    error.message || "No se pudo confirmar la recepción"
                );
                return;
            }

            toast.success("Recepción confirmada");
            cancelarCaptura();
            await obtenerTraspasos();
        } finally {
            setProcesando(false);
        }
    };

    const traspasosFiltrados = traspasos.filter((traspaso) =>
        filtro === "todos" ? true : traspaso.estado === filtro
    );

    const formatoFecha = (fecha: string) =>
        new Date(fecha).toLocaleString("es-MX", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });

    const estiloEstado = (estado: string) => {
        switch (estado) {
            case "enviado":
                return "bg-amber-50 text-amber-700 ring-amber-600/20";
            case "recibido":
                return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
            case "recibido_con_diferencia":
                return "bg-orange-50 text-orange-700 ring-orange-600/20";
            case "cancelado":
                return "bg-slate-100 text-slate-500 ring-slate-500/20";
            default:
                return "bg-slate-100 text-slate-600 ring-slate-500/20";
        }
    };

    const esTraspasoDeHoy = (fecha: string) => {
        const fechaTraspaso = new Date(fecha);

        const hoy = new Date();

        return (
            fechaTraspaso.getFullYear() === hoy.getFullYear() &&
            fechaTraspaso.getMonth() === hoy.getMonth() &&
            fechaTraspaso.getDate() === hoy.getDate()
        );
    };

    const filtros = [
        { value: "todos", label: "Todos", count: traspasos.length },
        {
            value: "enviado",
            label: "Por recibir",
            count: traspasos.filter((t) => t.estado === "enviado").length,
        },
        {
            value: "recibido",
            label: "Recibidos",
            count: traspasos.filter((t) => t.estado === "recibido").length,
        },
        {
            value: "recibido_con_diferencia",
            label: "Con diferencias",
            count: traspasos.filter(
                (t) => t.estado === "recibido_con_diferencia"
            ).length,
        },
        {
            value: "cancelado",
            label: "Cancelados",
            count: traspasos.filter((t) => t.estado === "cancelado").length,
        },
    ];

    return (
        <section className="space-y-5">
            {/* Encabezado del módulo */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                        <ArrowLeftRight size={23} />
                    </div>

                    <div>
                        <h2 className="text-xl font-bold text-slate-900">
                            Traspasos entre sucursales
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            Consulta los envíos y registra las cantidades recibidas.
                        </p>
                    </div>
                </div>

                <button
                    onClick={() => void obtenerTraspasos()}
                    disabled={loading}
                    className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                    Actualizar
                </button>
            </div>

            {/* Resumen */}
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center gap-2 text-slate-500">
                        <Package size={17} />
                        <span className="text-xs font-medium sm:text-sm">
                            Total
                        </span>
                    </div>
                    <p className="mt-2 text-2xl font-bold text-slate-900">
                        {traspasos.length}
                    </p>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                    <div className="flex items-center gap-2 text-amber-700">
                        <Clock3 size={17} />
                        <span className="text-xs font-medium sm:text-sm">
                            Por recibir
                        </span>
                    </div>
                    <p className="mt-2 text-2xl font-bold text-amber-800">
                        {traspasos.filter((t) => t.estado === "enviado").length}
                    </p>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                    <div className="flex items-center gap-2 text-emerald-700">
                        <CheckCircle2 size={17} />
                        <span className="text-xs font-medium sm:text-sm">
                            Recibidos
                        </span>
                    </div>
                    <p className="mt-2 text-2xl font-bold text-emerald-800">
                        {traspasos.filter((t) => t.estado === "recibido").length}
                    </p>
                </div>

                <div className="rounded-xl border border-orange-200 bg-orange-50/50 p-4">
                    <div className="flex items-center gap-2 text-orange-700">
                        <ArrowDownLeft size={17} />
                        <span className="text-xs font-medium sm:text-sm">
                            Con diferencias
                        </span>
                    </div>
                    <p className="mt-2 text-2xl font-bold text-orange-800">
                        {traspasos.filter(
                            (t) => t.estado === "recibido_con_diferencia"
                        ).length}
                    </p>
                </div>
            </div>

            {/* Filtros */}
            <div className="flex gap-2 overflow-x-auto pb-1">
                {filtros.map((opcion) => (
                    <button
                        key={opcion.value}
                        onClick={() => setFiltro(opcion.value)}
                        className={`cursor-pointer inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                            filtro === opcion.value
                                ? "bg-indigo-600 text-white"
                                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                    >
                        {opcion.label}
                        <span
                            className={`rounded-md px-1.5 py-0.5 text-xs ${
                                filtro === opcion.value
                                    ? "bg-white/20 text-white"
                                    : "bg-slate-100 text-slate-600"
                            }`}
                        >
                            {opcion.count}
                        </span>
                    </button>
                ))}
            </div>

            {/* Contenido */}
            {loading ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
                    <LoaderCircle
                        className="animate-spin text-indigo-600"
                        size={28}
                    />
                    <p className="mt-3 text-sm text-slate-500">
                        Cargando traspasos...
                    </p>
                </div>
            ) : traspasosFiltrados.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-14 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                        <ArrowLeftRight size={24} />
                    </div>
                    <h3 className="mt-4 font-semibold text-slate-900">
                        {filtro === "todos"
                            ? "Todavía no hay traspasos"
                            : "No hay traspasos en esta categoría"}
                    </h3>
                    <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                        Los movimientos entre sucursales aparecerán aquí cuando se registren.
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {traspasosFiltrados.map((traspaso) => {
                        const abierto = expandido === traspaso.id;
                        const capturando = recibiendo === traspaso.id;
                        const productos = traspaso.productos ?? [];

                        return (
                            <article
                                key={traspaso.id}
                                className={`overflow-hidden rounded-xl border bg-white transition ${
                                    capturando
                                        ? "border-indigo-300 shadow-sm"
                                        : "border-slate-200"
                                }`}
                            >
                                {/* Resumen de cada traspaso */}
                                <div className="p-4 sm:p-5">
                                    <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                                        <div className="min-w-0 flex-1 space-y-3">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-sm font-bold text-slate-900">
                                                    Traspaso #
                                                    {String(traspaso.id).padStart(3, "0")}
                                                </span>

                                                {esTraspasoDeHoy(traspaso.creado_en) && (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
                                                        <Clock3 size={12} />
                                                        HOY
                                                    </span>
                                                )}

                                                <span
                                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${estiloEstado(traspaso.estado)}`}
                                                >
                                                    {traspaso.estado === "recibido" ? (
                                                        <CheckCircle2 size={13} />
                                                    ) : traspaso.estado === "enviado" ? (
                                                        <Clock3 size={13} />
                                                    ) : null}

                                                    {estados[traspaso.estado] ?? traspaso.estado}
                                                </span>
                                            </div>

                                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                                                <div className="flex min-w-0 items-center gap-2">
                                                    <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
                                                        <Store size={17} />
                                                    </div>
                                                    <span className="truncate text-sm font-semibold text-slate-800">
                                                        {traspaso.sucursal_origen}
                                                    </span>
                                                </div>

                                                <ArrowLeftRight
                                                    size={17}
                                                    className="ml-1 hidden shrink-0 text-indigo-500 sm:block"
                                                />

                                                <div className="flex min-w-0 items-center gap-2">
                                                    <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                                                        <Store size={17} />
                                                    </div>
                                                    <span className="truncate text-sm font-semibold text-slate-800">
                                                        {traspaso.sucursal_destino}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                                                <span>
                                                    {formatoFecha(traspaso.creado_en)}
                                                </span>
                                                <span>
                                                    Enviado por {traspaso.usuario_envia}
                                                </span>
                                                {traspaso.usuario_recibe && (
                                                    <span>
                                                        Recibió {traspaso.usuario_recibe}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex flex-col gap-2 sm:flex-row xl:shrink-0">
                                            <button
                                                onClick={() =>
                                                    setExpandido(
                                                        abierto ? null : traspaso.id
                                                    )
                                                }
                                                className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                                            >
                                                <Package size={16} />
                                                {productos.length} productos
                                                {abierto ? (
                                                    <ChevronUp size={16} />
                                                ) : (
                                                    <ChevronDown size={16} />
                                                )}
                                            </button>

                                            {traspaso.estado === "enviado" &&
                                                !capturando && (
                                                    <button
                                                        onClick={() =>
                                                            iniciarRecepcion(traspaso)
                                                        }
                                                        className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                                                    >
                                                        <Check size={16} />
                                                        Recibir traspaso
                                                    </button>
                                                )}
                                        </div>
                                    </div>

                                    {traspaso.observaciones && (
                                        <div className="mt-4 rounded-lg bg-slate-50 px-3.5 py-3 text-sm text-slate-600">
                                            <span className="font-semibold text-slate-700">
                                                Nota del envío:{" "}
                                            </span>
                                            {traspaso.observaciones}
                                        </div>
                                    )}
                                </div>

                                {/* Detalle expandible */}
                                {abierto && (
                                    <div className="border-t border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                                        {capturando && (
                                            <div className="mb-4 rounded-lg border border-indigo-200 bg-indigo-50 p-3.5">
                                                <h3 className="text-sm font-semibold text-indigo-900">
                                                    Confirmar recepción
                                                </h3>
                                                <p className="mt-1 text-xs leading-5 text-indigo-800">
                                                    Revisa la cantidad que llegó físicamente de cada producto. Si hay faltantes o sobrantes, registra la cantidad real y una observación.
                                                </p>
                                            </div>
                                        )}

                                        <div className="space-y-3">
                                            {productos.map((producto) => (
                                                <div
                                                    key={producto.producto_id}
                                                    className="rounded-lg border border-slate-200 bg-white p-4"
                                                >
                                                    <div className="flex items-start gap-3">
                                                        <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
                                                            <Package size={18} />
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <p className="font-semibold text-slate-900">
                                                                {producto.nombre}
                                                            </p>
                                                            <p className="mt-1 text-xs text-slate-500">
                                                                Producto #{producto.producto_id}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                                        <div className="rounded-lg bg-slate-50 p-3">
                                                            <p className="text-xs font-medium text-slate-500">
                                                                Cantidad enviada
                                                            </p>
                                                            <p className="mt-1 text-lg font-bold text-slate-900">
                                                                {producto.cantidad_enviada}
                                                            </p>
                                                        </div>

                                                        <div className="rounded-lg bg-slate-50 p-3">
                                                            {capturando ? (
                                                                <>
                                                                    <label
                                                                        htmlFor={`recibida-${traspaso.id}-${producto.producto_id}`}
                                                                        className="mb-1.5 block text-xs font-medium text-slate-600"
                                                                    >
                                                                        Cantidad recibida
                                                                    </label>
                                                                    <input
                                                                        id={`recibida-${traspaso.id}-${producto.producto_id}`}
                                                                        type="number"
                                                                        min="0"
                                                                        step="any"
                                                                        value={
                                                                            cantidades[producto.producto_id] ?? ""
                                                                        }
                                                                        onChange={(e) =>
                                                                            setCantidades((prev) => ({
                                                                                ...prev,
                                                                                [producto.producto_id]:
                                                                                    e.target.value,
                                                                            }))
                                                                        }
                                                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                                                    />
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <p className="text-xs font-medium text-slate-500">
                                                                        Cantidad recibida
                                                                    </p>
                                                                    <p className="mt-1 text-lg font-bold text-slate-900">
                                                                        {producto.cantidad_recibida ??
                                                                            "Pendiente"}
                                                                    </p>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {capturando ? (
                                                        <div className="mt-3">
                                                            <label
                                                                htmlFor={`observacion-${traspaso.id}-${producto.producto_id}`}
                                                                className="mb-1.5 block text-xs font-medium text-slate-600"
                                                            >
                                                                Observaciones del producto
                                                            </label>
                                                            <input
                                                                id={`observacion-${traspaso.id}-${producto.producto_id}`}
                                                                value={
                                                                    observacionesRecepcion[producto.producto_id] ?? ""
                                                                }
                                                                onChange={(e) =>
                                                                    setObservacionesRecepcion((prev) => ({
                                                                        ...prev,
                                                                        [producto.producto_id]:
                                                                            e.target.value,
                                                                    }))
                                                                }
                                                                placeholder="Ej. Llegaron 2 piezas dañadas"
                                                                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                                            />
                                                        </div>
                                                    ) : producto.observaciones ? (
                                                        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">
                                                            {producto.observaciones}
                                                        </p>
                                                    ) : null}
                                                </div>
                                            ))}
                                        </div>

                                        {capturando && (
                                            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                                <button
                                                    onClick={cancelarCaptura}
                                                    disabled={procesando}
                                                    className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                                                >
                                                    Cancelar captura
                                                </button>

                                                <button
                                                    onClick={() =>
                                                        void confirmarRecepcion(traspaso)
                                                    }
                                                    disabled={procesando}
                                                    className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {procesando ? (
                                                        <LoaderCircle
                                                            size={17}
                                                            className="animate-spin"
                                                        />
                                                    ) : (
                                                        <Check size={17} />
                                                    )}
                                                    {procesando
                                                        ? "Guardando recepción..."
                                                        : "Confirmar recepción"}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {traspaso.estado === "enviado" && !capturando && (
                                    <div className="flex justify-end border-t border-slate-100 px-4 py-3 sm:px-5">
                                        <button
                                            onClick={() => setTraspasoACancelar(traspaso)}
                                            disabled={procesando}
                                            className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                                        >
                                            <X size={15} />
                                            Cancelar traspaso
                                        </button>
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}
            
{traspasoACancelar && (
    <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        onMouseDown={(e) => {
            if (
                e.target === e.currentTarget &&
                !procesando
            ) {
                setTraspasoACancelar(null);
            }
        }}
    >
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-cancelacion"
            className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
            {/* Encabezado */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-600">
                        <X size={19} strokeWidth={2.5} />
                    </div>

                    <span className="text-sm font-semibold text-slate-500">
                        Confirmación de acción
                    </span>
                </div>

                <button
                    type="button"
                    disabled={procesando}
                    onClick={() => setTraspasoACancelar(null)}
                    aria-label="Cerrar modal"
                    className="cursor-pointer flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                >
                    <X size={18} />
                </button>
            </div>

            {/* Contenido */}
            <div className="px-6 pb-6 pt-5">
                <h3
                    id="titulo-cancelacion"
                    className="text-xl font-bold tracking-tight text-slate-900"
                >
                    ¿Cancelar traspaso?
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                    Esta acción cancelará el movimiento entre sucursales.
                    Revisa los datos antes de continuar.
                </p>

                {/* Resumen del traspaso */}
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                            Traspaso
                        </span>

                        <span className="rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs font-semibold text-slate-700">
                            #{String(traspasoACancelar.id).padStart(3, "0")}
                        </span>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="min-w-0 flex-1">
                            <p className="text-xs text-slate-400">
                                Origen
                            </p>
                            <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                                {traspasoACancelar.sucursal_origen}
                            </p>
                        </div>

                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400">
                            <ArrowLeftRight size={16} />
                        </div>

                        <div className="min-w-0 flex-1 text-right">
                            <p className="text-xs text-slate-400">
                                Destino
                            </p>
                            <p className="mt-1 break-words text-sm font-semibold text-slate-800">
                                {traspasoACancelar.sucursal_destino}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Advertencia */}
                <div className="mt-4 flex gap-3 rounded-lg border border-red-100 bg-red-50/70 p-3">
                    <div className="mt-0.5 shrink-0 text-red-600">
                        <X size={16} strokeWidth={2.5} />
                    </div>

                    <p className="text-xs leading-5 text-red-700">
                        El traspaso quedará marcado como cancelado y no
                        podrá recibirse mediante el flujo habitual.
                    </p>
                </div>
            </div>

            {/* Acciones */}
            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row sm:justify-end">
                <button
                    type="button"
                    disabled={procesando}
                    onClick={() => setTraspasoACancelar(null)}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    Volver
                </button>

                <button
                    type="button"
                    disabled={procesando}
                    onClick={() =>
                        void cancelarTraspaso(traspasoACancelar.id)
                    }
                    className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {procesando && (
                        <LoaderCircle
                            size={16}
                            className="animate-spin"
                        />
                    )}

                    {procesando
                        ? "Cancelando..."
                        : "Confirmar cancelación"}
                </button>
            </div>
        </div>
    </div>
)}

        </section>
    );
}
