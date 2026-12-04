
import { useCallback, useEffect, useRef, useState } from "react";
import {
    Bell,
    Check,
    CheckCheck,
    LoaderCircle,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/useAuth";

interface Notificacion {
    id: number;
    destinatario_id: string;
    tipo: string;
    titulo: string;
    mensaje: string | null;
    datos: Record<string, unknown>;
    leida: boolean;
    creada_por: string | null;
    created_at: string;
}

interface SolicitudEliminacion {
    id: number;
    detalle_lista_id: number | null;
    lista_id: number;
    producto_id: number;
    producto_nombre: string;
    cantidad: number;
    cantidad_surtida: number;
    solicitado_por: string;
    solicitante_nombre?: string;
    motivo: string | null;
    estado: "pendiente" | "autorizada" | "rechazada";
    created_at: string;
}

export default function Notificaciones() {
    const { usuario } = useAuth();
    const usuarioId = usuario?.id ?? null;
    const usuarioActivo = usuario?.activo ?? false;

    const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
    const [noLeidas, setNoLeidas] = useState(0);
    const [abierto, setAbierto] = useState(false);
    const [loading, setLoading] = useState(false);
    const [actualizando, setActualizando] = useState<number | null>(null);
    const esAdmin = usuario?.rol === "admin";
    const [solicitudes, setSolicitudes] = useState<SolicitudEliminacion[]>([]);
    const [resolviendoId, setResolviendoId] = useState<number | null>(null);
    const [confirmacion, setConfirmacion] = useState<{
        id: number;
        aprobar: boolean;
    } | null>(null);

    const usuarioIdRef = useRef<string | null>(usuario?.id ?? null);
    const mountedRef = useRef(false);

    const cargarNotificaciones = useCallback(async () => {
        if (!usuarioId || !usuarioActivo) return;

        setLoading(true);

        const [resultado, conteo, solicitudesResultado] = await Promise.all([
            supabase
                .from("notificaciones")
                .select("*")
                .eq("destinatario_id", usuarioId)
                .order("created_at", { ascending: false })
                .limit(20),

            supabase
                .from("notificaciones")
                .select("id", { count: "exact", head: true })
                .eq("destinatario_id", usuarioId)
                .eq("leida", false),

            esAdmin
                ? supabase
                    .from("solicitudes_eliminacion_lista")
                    .select(`
                        id,
                        detalle_lista_id,
                        lista_id,
                        producto_id,
                        producto_nombre,
                        cantidad,
                        cantidad_surtida,
                        solicitado_por,
                        motivo,
                        estado,
                        created_at
                    `)
                    .eq("estado", "pendiente")
                    .order("created_at", { ascending: false })
                    .limit(50)
                : Promise.resolve({ data: [], error: null }),
        ]);

        if (!mountedRef.current || usuarioIdRef.current !== usuarioId) {
            return;
        }

        if (resultado.error) {
            console.error("Error al cargar notificaciones:", resultado.error);
        } else {
            setNotificaciones((resultado.data ?? []) as Notificacion[]);
        }

        if (conteo.error) {
            console.error("Error al consultar notificaciones no leídas:", conteo.error);
        } else {
            setNoLeidas(conteo.count ?? 0);
        }

        if (esAdmin) {
            if (solicitudesResultado.error) {
                console.error(
                    "Error al cargar solicitudes pendientes:",
                    solicitudesResultado.error
                );
            } else {
                const solicitudesData = (solicitudesResultado.data ?? []) as SolicitudEliminacion[];

                // Consultar nombres de quienes realizaron las solicitudes.
                const idsSolicitantes = [
                    ...new Set(solicitudesData.map((s) => s.solicitado_por)),
                ];

                let nombresUsuarios: Record<string, string> = {};

                if (idsSolicitantes.length > 0) {
                    const { data: usuariosData, error: usuariosError } = await supabase
                        .from("usuarios")
                        .select("id, nombre")
                        .in("id", idsSolicitantes);

                    if (usuariosError) {
                        console.error("Error al consultar solicitantes:", usuariosError);
                    } else {
                        nombresUsuarios = Object.fromEntries(
                            (usuariosData ?? []).map((u) => [u.id, u.nombre])
                        );
                    }
                }

                if (!mountedRef.current || usuarioIdRef.current !== usuarioId) {
                    return;
                }

                setSolicitudes(
                    solicitudesData.map((solicitud) => ({
                        ...solicitud,
                        solicitante_nombre:
                            nombresUsuarios[solicitud.solicitado_por] ??
                            solicitud.solicitado_por.slice(0, 8),
                    }))
                );
            }
        } else {
            setSolicitudes([]);
        }

        setLoading(false);
    }, [usuarioId, usuarioActivo, esAdmin]);

    useEffect(() => {
        mountedRef.current = true;
        usuarioIdRef.current = usuarioId;

        if (!usuarioId || !usuarioActivo) {
            setNotificaciones([]);
            setNoLeidas(0);
            setAbierto(false);
            setSolicitudes([]);
            setConfirmacion(null);

            return () => {
                mountedRef.current = false;
            };
        }

        void cargarNotificaciones();

        const canal = supabase
            .channel(`notificaciones-${usuarioId}`)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "notificaciones",
                    filter: `destinatario_id=eq.${usuarioId}`,
                },
                () => {
                    void cargarNotificaciones();
                }
            )
            .subscribe();
        return () => {
            mountedRef.current = false;
            void supabase.removeChannel(canal);
        };
    }, [usuarioId, usuarioActivo, cargarNotificaciones]);

    const marcarComoLeida = async (id: number) => {
        if (!usuario?.id) return;

        setActualizando(id);

        const { error } = await supabase
            .from("notificaciones")
            .update({ leida: true })
            .eq("id", id)
            .eq("destinatario_id", usuario.id)
            .eq("leida", false);

        if (error) {
            console.error("Error al marcar notificación:", error);
        } else {
            await cargarNotificaciones();
        }

        setActualizando(null);
    };

    const marcarTodasComoLeidas = async () => {
        if (!usuario?.id || noLeidas === 0) return;

        setLoading(true);

        const { error } = await supabase
            .from("notificaciones")
            .update({ leida: true })
            .eq("destinatario_id", usuario.id)
            .eq("leida", false);

        if (error) {
            console.error("Error al marcar todas las notificaciones:", error);
        } else {
            await cargarNotificaciones();
        }

        setLoading(false);
    };

    const resolverSolicitud = async () => {
        if (!esAdmin || !confirmacion) return;

        const { id, aprobar } = confirmacion;

        setResolviendoId(id);

        const { error } = await supabase.rpc(
            "resolver_solicitud_eliminacion_lista",
            {
                p_solicitud_id: id,
                p_aprobar: aprobar,
            }
        );

        if (error) {
            console.error("Error al resolver solicitud:", error);
            // La solicitud permanece pendiente y se puede volver a intentar.
            setResolviendoId(null);
            setConfirmacion(null);
            return;
        }

        // Marcar como leída únicamente la notificación
        // del administrador que acaba de resolver la solicitud.
        const { error: errorNotificacion } = await supabase
            .from("notificaciones")
            .update({ leida: true })
            .eq("destinatario_id", usuarioId)
            .eq("tipo", "solicitud_eliminacion_lista")
            .eq("datos->>solicitud_id", String(id))
            .eq("leida", false);

        if (errorNotificacion) {
            console.error(
                "No se pudo marcar la notificación como leída:",
                errorNotificacion
            );
        }

        setResolviendoId(null);
        setConfirmacion(null);

        await cargarNotificaciones();
    };

    if (!usuarioId || !usuarioActivo) return null;

    return (
        <div className="fixed right-4 top-3 z-50 lg:right-6 lg:top-4">
            <div className="relative">
                <button
                    type="button"
                    onClick={() => setAbierto((actual) => !actual)}
                    aria-label="Notificaciones"
                    aria-expanded={abierto}
                    className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-slate-800"
                >
                    <Bell size={21} />

                    {noLeidas > 0 && (
                        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white ring-2 ring-white">
                            {noLeidas > 99 ? "99+" : noLeidas}
                        </span>
                    )}
                </button>

                {abierto && (
                    <div className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                            <div>
                                <h2 className="text-sm font-semibold text-slate-800">
                                    Notificaciones
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    {noLeidas === 0
                                        ? "Estás al día"
                                        : `${noLeidas} sin leer`}
                                </p>
                            </div>

                            {noLeidas > 0 && (
                                <button
                                    type="button"
                                    onClick={marcarTodasComoLeidas}
                                    disabled={loading}
                                    className="flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <CheckCheck size={15} />
                                    Leer todas
                                </button>
                            )}
                        </div>

                        <div className="max-h-[min(420px,65vh)] overflow-y-auto">
                            {esAdmin && (
                                <div className="border-b border-slate-200 bg-slate-50/70">
                                <div className="flex items-center justify-between px-4 py-3">
                                    <div>
                                        <h3 className="text-sm font-semibold text-slate-800">
                                            Solicitudes de eliminación
                                        </h3>
                                        <p className="mt-0.5 text-xs text-slate-500">
                                            Requieren tu autorización
                                        </p>
                                    </div>

                                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">
                                        {solicitudes.length}
                                    </span>
                                </div>

                                {solicitudes.length === 0 ? (
                                    <p className="px-4 pb-4 text-xs text-slate-500">
                                        No hay solicitudes pendientes.
                                    </p>
                                ) : (
                                    <div className="space-y-3 px-3 pb-3">
                                        {solicitudes.map((solicitud) => (
                                            <div
                                                key={solicitud.id}
                                                className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-semibold text-slate-800">
                                                            {solicitud.producto_nombre}
                                                        </p>

                                                        <p className="mt-1 text-xs text-slate-500">
                                                            Lista #{solicitud.lista_id}
                                                        </p>
                                                    </div>

                                                    <span className="shrink-0 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700">
                                                        Pendiente
                                                    </span>
                                                </div>

                                                <div className="mt-3 grid grid-cols-2 gap-2">
                                                    <div className="rounded-lg bg-slate-50 p-2">
                                                        <p className="text-[11px] text-slate-500">
                                                            Cantidad solicitada
                                                        </p>
                                                        <p className="mt-0.5 text-sm font-semibold text-slate-800">
                                                            {solicitud.cantidad}
                                                        </p>
                                                    </div>

                                                    <div className="rounded-lg bg-blue-50 p-2">
                                                        <p className="text-[11px] text-blue-600">
                                                            Cantidad surtida
                                                        </p>
                                                        <p className="mt-0.5 text-sm font-semibold text-blue-700">
                                                            {solicitud.cantidad_surtida}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="mt-3 space-y-1">
                                                    <p className="text-xs text-slate-500">
                                                        Solicitado por:{" "}
                                                        <span className="font-medium text-slate-700">
                                                            {solicitud.solicitante_nombre}
                                                        </span>
                                                    </p>

                                                    {solicitud.motivo && (
                                                        <p className="text-xs text-slate-500">
                                                            Motivo: {solicitud.motivo}
                                                        </p>
                                                    )}

                                                    <p className="text-[11px] text-slate-400">
                                                        {new Intl.DateTimeFormat("es-MX", {
                                                            dateStyle: "short",
                                                            timeStyle: "short",
                                                        }).format(new Date(solicitud.created_at))}
                                                    </p>
                                                </div>

                                                {confirmacion?.id === solicitud.id ? (
                                                    <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                                        <p className="text-xs font-medium text-slate-700">
                                                            {confirmacion.aprobar
                                                                ? "¿Confirmas la eliminación física de este producto?"
                                                                : "¿Confirmas que deseas rechazar esta solicitud?"}
                                                        </p>

                                                        <div className="mt-3 flex gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => void resolverSolicitud()}
                                                                disabled={resolviendoId === solicitud.id}
                                                                className={`flex-1 rounded-lg px-2 py-2 text-xs font-semibold text-white transition disabled:opacity-60 cursor-pointer ${
                                                                    confirmacion.aprobar
                                                                        ? "bg-red-600 hover:bg-red-700"
                                                                        : "bg-slate-700 hover:bg-slate-800"
                                                                }`}
                                                            >
                                                                {resolviendoId === solicitud.id ? (
                                                                    <LoaderCircle
                                                                        size={15}
                                                                        className="mx-auto animate-spin"
                                                                    />
                                                                ) : (
                                                                    "Sí, confirmar"
                                                                )}
                                                            </button>

                                                            <button
                                                                type="button"
                                                                onClick={() => setConfirmacion(null)}
                                                                disabled={resolviendoId === solicitud.id}
                                                                className="flex-1 rounded-lg bg-white px-2 py-2 text-xs font-semibold text-slate-600 border border-slate-200 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                                                            >
                                                                Cancelar
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="mt-3 flex gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                               setConfirmacion({
                                                                    id: solicitud.id,
                                                                    aprobar: true,
                                                                })
                                                            }
                                                            className="flex-1 rounded-lg bg-red-600 px-2 py-2 text-xs font-semibold text-white transition hover:bg-red-700 cursor-pointer"
                                                        >
                                                            Autorizar
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setConfirmacion({
                                                                    id: solicitud.id,
                                                                    aprobar: false,
                                                                })
                                                            }
                                                            className="flex-1 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 cursor-pointer"
                                                        >
                                                            Rechazar
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                            {loading && notificaciones.length === 0 ? (
                                <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-slate-500">
                                    <LoaderCircle size={17} className="animate-spin" />
                                    Cargando notificaciones...
                                </div>
                            ) : notificaciones.length === 0 ? (
                                <div className="flex flex-col items-center px-5 py-10 text-center">
                                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                                        <Bell size={20} />
                                    </div>
                                    <p className="text-sm font-medium text-slate-700">
                                        No tienes notificaciones
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Aquí aparecerán las novedades del sistema.
                                    </p>
                                </div>
                            ) : (
                                notificaciones.map((notificacion) => (
                                    <div
                                        key={notificacion.id}
                                        className={`border-b border-slate-100 px-4 py-3 last:border-b-0 ${
                                            notificacion.leida
                                                ? "bg-white"
                                                : "bg-blue-50/60"
                                        }`}
                                    >
                                        <div className="flex items-start gap-3">
                                            <div
                                                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                                                    notificacion.leida
                                                        ? "bg-slate-100 text-slate-500"
                                                        : "bg-blue-100 text-blue-600"
                                                }`}
                                            >
                                                <Bell size={16} />
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-semibold text-slate-800">
                                                    {notificacion.titulo}
                                                </p>

                                                {notificacion.mensaje && (
                                                    <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-600">
                                                        {notificacion.mensaje}
                                                    </p>
                                                )}

                                                <p className="mt-2 text-[11px] text-slate-400">
                                                    {new Intl.DateTimeFormat("es-MX", {
                                                        dateStyle: "short",
                                                        timeStyle: "short",
                                                    }).format(new Date(notificacion.created_at))}
                                                </p>
                                            </div>

                                            {!notificacion.leida && (
                                                <button
                                                    type="button"
                                                    onClick={() => marcarComoLeida(notificacion.id)}
                                                    disabled={actualizando === notificacion.id}
                                                    title="Marcar como leída"
                                                    aria-label="Marcar como leída"
                                                    className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-blue-100 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {actualizando === notificacion.id ? (
                                                        <LoaderCircle
                                                            size={16}
                                                            className="animate-spin"
                                                        />
                                                    ) : (
                                                        <Check size={16} />
                                                    )}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {notificaciones.length > 0 && (
                            <div className="border-t border-slate-100 bg-slate-50 px-4 py-2">
                                <p className="text-center text-[11px] text-slate-500">
                                    Mostrando las últimas 20 notificaciones
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
