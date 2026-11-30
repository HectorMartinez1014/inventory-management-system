
import { supabase } from "../lib/supabase";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    UserRound,
    PackageCheck,
    Pencil,
    Clock3,
    CircleCheck,
    Package,
    CircleX,
    Search,
    CalendarDays,
    ClipboardList,
    Check,
    Truck,
    Filter,
} from "lucide-react";

import type { histListaDetalle } from "../types/histListaDetalle";
import { formatearCantidad } from "../utils/formatearCantidad";

type FiltroEstado = "todos" | "completos" | "parciales" | "sinSurtir";

export default function DetalleListaHist() {
    const navigate = useNavigate();
    const { id } = useParams();

    const [lista, setLista] = useState<histListaDetalle | null>(null);
    const [loading, setLoading] = useState(true);
    const [busqueda, setBusqueda] = useState("");
    const [filtro, setFiltro] = useState<FiltroEstado>("todos");

    const obtenerLista = useCallback(async () => {
        setLoading(true);

        const { data, error } = await supabase
            .from("listas")
            .select(`
                id,
                fecha,
                estado,
                observaciones,
                creada_automaticamente,
                surtido_iniciado_en,
                lista_confirmada_en,
                sucursal: sucursal_id(
                    nombre
                ),
                iniciado:surtido_iniciado_por(
                    nombre
                ),
                confirmado:lista_confirmada_por(
                    nombre
                ),
                detalle_lista(
                    id,
                    cantidad,
                    cantidad_surtida,
                    created_at,
                    ultima_modificacion,
                    creado:created_by(
                        nombre
                    ),
                    editado:updated_by(
                        nombre
                    ),
                    surtido:surtido_por(
                        nombre
                    ),
                    producto:producto_id(
                        id,
                        nombre,
                        unidad_stock,
                        unidad_compra,
                        factor_compra
                    )
                )
            `)
            .eq("id", id)
            .single();

        if (error) {
            console.error("Error al obtener historial:", error);
            setLista(null);
        } else if (data) {
            setLista(data as unknown as histListaDetalle);
        }

        setLoading(false);
    }, [id]);

    useEffect(() => {
        if (id) {
            void obtenerLista();
        }
    }, [id, obtenerLista]);

    const totalProductos = lista?.detalle_lista.length ?? 0;

    const completos = lista?.detalle_lista.filter(
        (p) => p.cantidad_surtida >= p.cantidad && p.cantidad_surtida > 0
    ).length ?? 0;

    const sinSurtir = lista?.detalle_lista.filter(
        (p) => p.cantidad_surtida === 0
    ).length ?? 0;

    const parciales = totalProductos - completos - sinSurtir;

    const totalSolicitado = lista?.detalle_lista.reduce(
        (acc, p) => acc + p.cantidad,
        0
    ) ?? 0;

    const totalSurtido = lista?.detalle_lista.reduce(
        (acc, p) => acc + p.cantidad_surtida,
        0
    ) ?? 0;

    const porcentaje = totalSolicitado <= 0
        ? 0
        : Math.min(Math.round((totalSurtido / totalSolicitado) * 100), 100);

    const productosFiltrados = useMemo(() => {
        if (!lista) return [];

        return lista.detalle_lista.filter((item) => {
            const coincideBusqueda = item.producto.nombre
                .toLowerCase()
                .includes(busqueda.trim().toLowerCase());

            const estado =
                item.cantidad_surtida === 0
                    ? "sinSurtir"
                    : item.cantidad_surtida >= item.cantidad
                        ? "completos"
                        : "parciales";

            const coincideFiltro =
                filtro === "todos" || filtro === estado;

            return coincideBusqueda && coincideFiltro;
        });
    }, [lista, busqueda, filtro]);

    function tiempoRelativo(fecha: string) {
        const ahora = new Date().getTime();
        const timestamp = new Date(fecha).getTime();

        if (Number.isNaN(timestamp)) return "Fecha no disponible";

        const diff = Math.max(0, Math.floor((ahora - timestamp) / 1000));

        if (diff < 60) return "Hace unos segundos";
        if (diff < 3600) return `Hace ${Math.floor(diff / 60)} min`;
        if (diff < 86400) return `Hace ${Math.floor(diff / 3600)} h`;
        if (diff < 604800) return `Hace ${Math.floor(diff / 86400)} días`;

        return new Date(fecha).toLocaleDateString("es-MX", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    }

    function obtenerEstado(cantidad: number, surtido: number) {
        if (surtido === 0) return "sinSurtir";
        if (surtido >= cantidad) return "completos";
        return "parciales";
    }

    const fechaLista = lista
        ? new Date(`${lista.fecha}T12:00:00`).toLocaleDateString("es-MX", {
            day: "numeric",
            month: "long",
            year: "numeric",
        })
        : "";

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                    <div className="h-9 w-9 rounded-full border-4 border-slate-200 border-t-indigo-600 animate-spin" />
                    <p className="text-sm font-medium text-slate-500">
                        Cargando historial...
                    </p>
                </div>
            </div>
        );
    }

    if (!lista) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-5">
                <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                        <ClipboardList size={27} />
                    </div>
                    <h2 className="text-lg font-bold text-slate-800">
                        No se encontró la lista
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        No fue posible encontrar la información de este historial.
                    </p>
                    <button
                        onClick={() => navigate("../listas/historialListas")}
                        className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                    >
                        <ArrowLeft size={17} />
                        Volver al historial
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 p-3 sm:p-5 lg:p-6">
            <div className="mx-auto max-w-7xl space-y-5">

                {/* Encabezado */}
                <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                    <div className="mb-5">
                        <button
                            onClick={() => navigate("../listas/historialListas")}
                            className="inline-flex cursor-pointer items-center gap-2 rounded-lg text-sm font-medium text-slate-500 transition hover:text-indigo-600"
                        >
                            <ArrowLeft size={17} />
                            Volver al historial
                        </button>
                    </div>

                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                            <div className="mb-2 flex flex-wrap items-center gap-2">
                                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                                    Lista #{String(lista.id).padStart(3, "0")}
                                </span>
                                <span className="text-slate-300">/</span>
                                <span className="text-xs text-slate-500">
                                    Historial de surtido
                                </span>
                            </div>

                            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                                {lista.sucursal.nombre}
                            </h1>

                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
                                <span className="inline-flex items-center gap-1.5">
                                    <CalendarDays size={15} />
                                    {fechaLista}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <ClipboardList size={15} />
                                    {lista.creada_automaticamente
                                        ? "Generada automáticamente"
                                        : "Creada manualmente"}
                                </span>
                            </div>
                        </div>

                        <span
                            className={`inline-flex w-fit items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold ${
                                lista.estado === "surtida"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : lista.estado === "surtiendo"
                                        ? "bg-blue-50 text-blue-700"
                                        : "bg-amber-50 text-amber-700"
                            }`}
                        >
                            {lista.estado === "surtida" ? (
                                <Check size={16} />
                            ) : lista.estado === "surtiendo" ? (
                                <Truck size={16} />
                            ) : (
                                <Clock3 size={16} />
                            )}
                            {lista.estado === "surtida"
                                ? "Surtida"
                                : lista.estado === "surtiendo"
                                    ? "En surtido"
                                    : "Pendiente"}
                        </span>
                    </div>
                </section>

                {/* Indicadores */}
                <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-medium text-slate-500 sm:text-sm">
                                Productos
                            </p>
                            <div className="rounded-xl bg-slate-100 p-2 text-slate-600">
                                <Package size={19} />
                            </div>
                        </div>
                        <p className="mt-3 text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl">
                            {totalProductos}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                            Registrados en la lista
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-medium text-slate-500 sm:text-sm">
                                Completos
                            </p>
                            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
                                <CircleCheck size={19} />
                            </div>
                        </div>
                        <p className="mt-3 text-2xl font-bold tabular-nums text-emerald-600 sm:text-3xl">
                            {completos}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                            Surtidos al 100%
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-medium text-slate-500 sm:text-sm">
                                Parciales
                            </p>
                            <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
                                <Clock3 size={19} />
                            </div>
                        </div>
                        <p className="mt-3 text-2xl font-bold tabular-nums text-amber-600 sm:text-3xl">
                            {parciales}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                            Surtido incompleto
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-medium text-slate-500 sm:text-sm">
                                Sin surtir
                            </p>
                            <div className="rounded-xl bg-red-50 p-2 text-red-600">
                                <CircleX size={19} />
                            </div>
                        </div>
                        <p className="mt-3 text-2xl font-bold tabular-nums text-red-600 sm:text-3xl">
                            {sinSurtir}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                            Sin unidades surtidas
                        </p>
                    </div>
                </section>

                {/* Información del surtido */}
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 px-4 py-4 sm:px-5">
                        <div className="flex items-center gap-2">
                            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                                <ClipboardList size={18} />
                            </div>
                            <div>
                                <h2 className="font-bold text-slate-800">
                                    Información del surtido
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Registro de actividad de la lista
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-x-8 gap-y-5 p-4 sm:grid-cols-2 sm:p-5">
                        <div className="flex items-start gap-3">
                            <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
                                <CalendarDays size={17} />
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs text-slate-500">
                                    Inicio del surtido
                                </p>
                                <p className="mt-1 text-sm font-semibold text-slate-800">
                                    {lista.surtido_iniciado_en
                                        ? new Date(lista.surtido_iniciado_en).toLocaleString("es-MX", {
                                            timeZone: "America/Mexico_City",
                                        })
                                        : "Sin iniciar"}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-start gap-3">
                            <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
                                <UserRound size={17} />
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs text-slate-500">
                                    Iniciado por
                                </p>
                                <p className="mt-1 text-sm font-semibold text-slate-800">
                                    {lista.iniciado?.nombre ?? "Sin registro"}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-start gap-3">
                            <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
                                <CircleCheck size={17} />
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs text-slate-500">
                                    Confirmada por
                                </p>
                                <p className="mt-1 text-sm font-semibold text-slate-800">
                                    {lista.confirmado?.nombre ?? (
                                        lista.estado === "surtida" ? "Sistema" : "Pendiente"
                                    )}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-start gap-3">
                            <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
                                <Clock3 size={17} />
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs text-slate-500">
                                    Confirmada el
                                </p>
                                <p className="mt-1 text-sm font-semibold text-slate-800">
                                    {lista.lista_confirmada_en && lista.estado === "surtida"
                                        ? new Date(lista.lista_confirmada_en).toLocaleString("es-MX", {
                                            timeZone: "America/Mexico_City",
                                        })
                                        : "Pendiente"}
                                </p>
                            </div>
                        </div>
                    </div>

                    {lista.observaciones && (
                        <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-4 sm:px-5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Observaciones
                            </p>
                            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                                {lista.observaciones}
                            </p>
                        </div>
                    )}
                </section>

                {/* Productos */}
                <section className="space-y-4">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">
                                    Productos de la lista
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    {totalProductos} productos registrados
                                </p>
                            </div>

                            <div className="w-full sm:max-w-xs">
                                <div className="relative">
                                    <Search
                                        size={17}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                    />
                                    <input
                                        type="text"
                                        value={busqueda}
                                        onChange={(e) => setBusqueda(e.target.value)}
                                        placeholder="Buscar producto..."
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-500/10"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Progreso general */}
                        <div className="mt-5 border-t border-slate-100 pt-4">
                            <div className="mb-2 flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-sm font-semibold text-slate-700">
                                        Progreso general del surtido
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate-400">
                                        {formatearCantidad(totalSurtido, "unidad")} de{" "}
                                        {formatearCantidad(totalSolicitado, "unidad")}
                                    </p>
                                </div>
                                <span className="text-lg font-bold tabular-nums text-indigo-600">
                                    {porcentaje}%
                                </span>
                            </div>

                            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                                <div
                                    className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                                    style={{ width: `${porcentaje}%` }}
                                />
                            </div>
                        </div>

                        {/* Filtros */}
                        <div className="mt-5 flex flex-wrap items-center gap-2">
                            <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400">
                                <Filter size={14} />
                                Filtrar:
                            </span>

                            {([
                                { id: "todos", label: "Todos", cantidad: totalProductos },
                                { id: "completos", label: "Completos", cantidad: completos },
                                { id: "parciales", label: "Parciales", cantidad: parciales },
                                { id: "sinSurtir", label: "Sin surtir", cantidad: sinSurtir },
                            ] as const).map((opcion) => (
                                <button
                                    key={opcion.id}
                                    onClick={() => setFiltro(opcion.id)}
                                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                                        filtro === opcion.id
                                            ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                                            : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                                    }`}
                                >
                                    {opcion.label}
                                    <span className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                                        filtro === opcion.id
                                            ? "bg-indigo-100 text-indigo-700"
                                            : "bg-slate-100 text-slate-500"
                                    }`}>
                                        {opcion.cantidad}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Tarjetas de productos */}
                    {productosFiltrados.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                                <Search size={22} />
                            </div>
                            <h3 className="mt-3 font-semibold text-slate-700">
                                No hay productos para mostrar
                            </h3>
                            <p className="mt-1 text-sm text-slate-400">
                                Prueba con otro nombre o cambia el filtro seleccionado.
                            </p>
                            {(busqueda || filtro !== "todos") && (
                                <button
                                    onClick={() => {
                                        setBusqueda("");
                                        setFiltro("todos");
                                    }}
                                    className="mt-4 cursor-pointer text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                                >
                                    Limpiar búsqueda y filtros
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                            {productosFiltrados.map((item) => {
                                const estado = obtenerEstado(
                                    item.cantidad,
                                    item.cantidad_surtida
                                );

                                const pendiente = Math.max(
                                    item.cantidad - item.cantidad_surtida,
                                    0
                                );

                                const avance = item.cantidad <= 0
                                    ? 0
                                    : Math.min(
                                        Math.round((item.cantidad_surtida / item.cantidad) * 100),
                                        100
                                    );

                                const configuracionEstado = {
                                    completos: {
                                        label: "Completo",
                                        badge: "bg-emerald-50 text-emerald-700",
                                        barra: "bg-emerald-500",
                                        icono: <CircleCheck size={15} />,
                                    },
                                    parciales: {
                                        label: "Parcial",
                                        badge: "bg-amber-50 text-amber-700",
                                        barra: "bg-amber-500",
                                        icono: <Clock3 size={15} />,
                                    },
                                    sinSurtir: {
                                        label: "Sin surtir",
                                        badge: "bg-red-50 text-red-700",
                                        barra: "bg-red-500",
                                        icono: <CircleX size={15} />,
                                    },
                                }[estado];

                                const unidad = item.producto.unidad_stock;
                                const unidadCompra = item.producto.unidad_compra;
                                const factorCompra = item.producto.factor_compra;

                                return (
                                    <article
                                        key={item.id}
                                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-200 hover:shadow-md sm:p-5"
                                    >
                                        {/* Nombre y estado */}
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <h3 className="font-semibold leading-snug text-slate-800">
                                                    {item.producto.nombre}
                                                </h3>
                                                <p className="mt-1 text-xs text-slate-400">
                                                    Unidad de inventario: {unidad}
                                                </p>
                                            </div>

                                            <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${configuracionEstado.badge}`}>
                                                {configuracionEstado.icono}
                                                {configuracionEstado.label}
                                            </span>
                                        </div>

                                        {/* Cantidades */}
                                        <div className="mt-4 grid grid-cols-3 gap-2">
                                            <div className="rounded-xl border border-slate-100 bg-slate-50 p-2.5">
                                                <p className="text-[11px] font-medium text-slate-400">
                                                    Solicitado
                                                </p>
                                                <p className="mt-1 text-sm font-bold leading-snug text-slate-800">
                                                    {formatearCantidad(
                                                        item.cantidad,
                                                        unidad,
                                                        unidadCompra,
                                                        factorCompra
                                                    )}
                                                </p>
                                            </div>

                                            <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-2.5">
                                                <p className="text-[11px] font-medium text-blue-500">
                                                    Surtido
                                                </p>
                                                <p className="mt-1 text-sm font-bold leading-snug text-blue-700">
                                                    {formatearCantidad(
                                                        item.cantidad_surtida,
                                                        unidad,
                                                        unidadCompra,
                                                        factorCompra
                                                    )}
                                                </p>
                                            </div>

                                            <div className="rounded-xl border border-red-100 bg-red-50/60 p-2.5">
                                                <p className="text-[11px] font-medium text-red-500">
                                                    Pendiente
                                                </p>
                                                <p className="mt-1 text-sm font-bold leading-snug text-red-700">
                                                    {formatearCantidad(
                                                        pendiente,
                                                        unidad,
                                                        unidadCompra,
                                                        factorCompra
                                                    )}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Avance */}
                                        <div className="mt-4">
                                            <div className="mb-1.5 flex items-center justify-between">
                                                <span className="text-xs font-medium text-slate-500">
                                                    Avance
                                                </span>
                                                <span className="text-xs font-bold tabular-nums text-slate-700">
                                                    {avance}%
                                                </span>
                                            </div>
                                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                                <div
                                                    className={`h-full rounded-full transition-all duration-500 ${configuracionEstado.barra}`}
                                                    style={{ width: `${avance}%` }}
                                                />
                                            </div>
                                        </div>

                                        {/* Responsables */}
                                        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5 text-slate-400">
                                                    <UserRound size={13} />
                                                    <span className="text-[10px] font-medium sm:text-xs">
                                                        Solicitó
                                                    </span>
                                                </div>
                                                <p className="mt-1 truncate text-xs font-semibold text-slate-700">
                                                    {item.creado?.nombre ?? "-"}
                                                </p>
                                            </div>

                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5 text-slate-400">
                                                    <Pencil size={13} />
                                                    <span className="text-[10px] font-medium sm:text-xs">
                                                        Editó
                                                    </span>
                                                </div>
                                                <p className="mt-1 truncate text-xs font-semibold text-slate-700">
                                                    {item.editado?.nombre ?? "-"}
                                                </p>
                                            </div>

                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5 text-slate-400">
                                                    <PackageCheck size={13} />
                                                    <span className="text-[10px] font-medium sm:text-xs">
                                                        Surtió
                                                    </span>
                                                </div>
                                                <p className="mt-1 truncate text-xs font-semibold text-slate-700">
                                                    {item.surtido?.nombre ?? "-"}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Última modificación */}
                                        <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                                            <div className="flex min-w-0 items-center gap-2 text-slate-400">
                                                <Clock3 size={14} className="shrink-0" />
                                                <span className="truncate text-[11px]">
                                                    Última modificación
                                                </span>
                                            </div>
                                            <span className="shrink-0 text-[11px] font-medium text-slate-500">
                                                {tiempoRelativo(item.ultima_modificacion)}
                                            </span>
                                        </div>

                                        {item.editado &&
                                            item.ultima_modificacion !== item.created_at && (
                                                <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-orange-600">
                                                    <Pencil size={12} />
                                                    Producto editado
                                                </div>
                                            )}
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
