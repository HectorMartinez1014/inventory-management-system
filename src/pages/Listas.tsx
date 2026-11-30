
import { useEffect, useState, useRef } from "react";
import { ArrowLeftRight, CheckCircle2, ClipboardList, Clock3, History, Package, Plus, RefreshCw, Store, } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { Lista } from "../types";
import { useNavigate } from "react-router-dom";
import ModalNuevaLista from "../components/modalNuevaLista";
import ModalNuevoTraspaso from "../components/modalNuevoTraspaso";
import TraspasosSucursal from "../components/TraspasosSucursal";
import { useAuth } from "../context/useAuth";
import ModalClaveSucursal from "../components/modalClaveSucursal";

type Pestana = "listas" | "traspasos";
type FiltroLista = "todas" | "pendiente" | "surtida" | "surtiendo";

export default function Listas() {
    const { esAdmin } = useAuth();
    const [listas, setListas] = useState<Lista[]>([]);
    const [loading, setLoading] = useState(false);
    const [pestana, setPestana] = useState<Pestana>("listas");
    const [filtro, setFiltro] = useState<FiltroLista>("todas");
    const [listaParaCapturar, setListaParaCapturar] = useState<Lista | null>(null);
    const [modalNuevaLista, setModalNuevaLista] = useState(false);
    const [modalNuevoTraspaso, setModalNuevoTraspaso] = useState(false);
    const [refreshTraspasos, setRefreshTraspasos] = useState(0);

    const actualizarRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const navigate = useNavigate();

    const obtenerListas = async (mostrarCarga = false) => {
        if (mostrarCarga) {
            setLoading(true);
        }

        try {
            const hoy = new Date().toLocaleDateString("en-CA");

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
                        cantidad_surtida
                    )
                `)
                .eq("fecha", hoy)
                .order("id");

            if (error) {
                console.error("Error al cargar listas:", error);
                return;
            }

            setListas((data ?? []) as unknown as Lista[]);
        } finally {
            if (mostrarCarga) {
                setLoading(false);
            }
        }
    };

    useEffect(() => {
        if (actualizarRef.current) {
            clearTimeout(actualizarRef.current);
        }

        actualizarRef.current = setTimeout(() => {
            void obtenerListas(true);
        }, 300);

        const programarActualizacion = () => {
            if (actualizarRef.current) {
                clearTimeout(actualizarRef.current);
            }

            actualizarRef.current = setTimeout(() => {
                void obtenerListas();
            }, 300);
        };

        const channel = supabase
            .channel("listas-tiempo-real")
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "listas",
                },
                programarActualizacion
            )
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "detalle_lista",
                },
                programarActualizacion
            )
            .subscribe();

        return () => {
            if (actualizarRef.current) {
                clearTimeout(actualizarRef.current);
            }

            void supabase.removeChannel(channel);
        };
    }, []);

    const listasPendientes = listas.filter(
        (lista) => lista.estado === "pendiente"
    ).length;

    const listasSurtidas = listas.filter(
        (lista) => lista.estado === "surtida"
    ).length;

    const listasSurtiendo = listas.filter(
        (lista) => lista.estado === "surtiendo"
    ).length;

    const progresoTotal = listas.reduce((total, lista) => {
        if (lista.estado === "surtiendo") return total + 0.5;
        if (lista.estado === "surtida") return total + 1;
        return total;
    }, 0);

    const porcentaje =
        listas.length === 0
            ? 0
            : Math.round((progresoTotal / listas.length) * 100);

    const listasFiltradas = listas.filter((lista) =>
        filtro === "todas" ? true : lista.estado === filtro
    );

    
    const iniciarSurtido = async (listaId: number) => {
        const { error } = await supabase.rpc("iniciar_surtido_lista", {
            p_lista_id: listaId,
        });

        if (error) {
            console.error(error);
            return;
        }

        navigate(`/listas/surtido/${listaId}`);
    };

    const capturarFaltantes = (lista: Lista) => {
        const claveSesion = `listas_sucursal_autorizada_${lista.sucursal.id}`;

        if (sessionStorage.getItem(claveSesion) === "true") {
            navigate(`/listas/${lista.id}`);
            return;
        }

        setListaParaCapturar(lista);
    };

    const fechaHoy = new Date().toLocaleDateString("es-MX", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });

    const filtros: { value: FiltroLista; label: string; count: number }[] = [
        { value: "todas", label: "Todas", count: listas.length },
        { value: "pendiente", label: "Pendientes", count: listasPendientes },
        { value: "surtiendo", label: "En proceso", count: listasSurtiendo },
        { value: "surtida", label: "Surtidas", count: listasSurtidas },
    ];

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-5 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl space-y-6">
                <header className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                            <Package size={25} />
                        </div>

                        <div>
                            <p className="text-sm font-medium text-indigo-600">
                                Operaciones de bodega
                            </p>
                            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                                Control de inventario
                            </h1>
                            <p className="mt-1 text-sm capitalize text-slate-500">
                                {fechaHoy}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                        {esAdmin && (
                            <button
                                onClick={() => setModalNuevaLista(true)}
                                className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                            >
                                <Plus size={18} />
                                Nueva lista
                            </button>
                        )}

                        <button
                            onClick={() => setModalNuevoTraspaso(true)}
                            className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            <ArrowLeftRight size={18} />
                            Nuevo traspaso
                        </button>
                        {esAdmin && (
                            <button
                                onClick={() => navigate("/listas/historialListas")}
                                className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                                <History size={18} />
                                Historial
                            </button>
                        )}
                    </div>
                </header>
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between gap-3">
                            <p className="text-sm font-medium text-slate-500">
                                Avance del día
                            </p>
                            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
                                <ClipboardList size={20} />
                            </div>
                        </div>

                        <div className="mt-3 flex items-baseline gap-2">
                            <span className="text-3xl font-bold text-slate-900">
                                {porcentaje}%
                            </span>
                            <span className="text-xs text-slate-500">
                                {listasSurtidas} de {listas.length} completadas
                            </span>
                        </div>

                        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                            <div
                                className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                                style={{ width: `${porcentaje}%` }}
                            />
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-slate-500">
                                Pendientes
                            </p>
                            <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
                                <Clock3 size={20} />
                            </div>
                        </div>
                        <p className="mt-3 text-3xl font-bold text-slate-900">
                            {listasPendientes}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            Listas por comenzar
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-slate-500">
                                En proceso
                            </p>
                            <div className="rounded-xl bg-blue-50 p-2 text-blue-600">
                                <RefreshCw size={20} />
                            </div>
                        </div>
                        <p className="mt-3 text-3xl font-bold text-slate-900">
                            {listasSurtiendo}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            Listas en surtido
                        </p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-slate-500">
                                Completadas
                            </p>
                            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
                                <CheckCircle2 size={20} />
                            </div>
                        </div>
                        <p className="mt-3 text-3xl font-bold text-slate-900">
                            {listasSurtidas}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            Listas surtidas hoy
                        </p>
                    </div>
                </section>
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-200 px-4 pt-3 sm:px-6">
                        <nav className="flex gap-6" aria-label="Secciones de bodega">
                            <button
                                onClick={() => setPestana("listas")}
                                className={`cursor-pointer relative inline-flex items-center gap-2 border-b-2 px-1 py-4 text-sm font-semibold transition ${
                                    pestana === "listas"
                                        ? "border-indigo-600 text-indigo-700"
                                        : "border-transparent text-slate-500 hover:text-slate-800"
                                }`}
                            >
                                <ClipboardList size={18} />
                                Listas de surtido
                                <span className={`rounded-full px-2 py-0.5 text-xs ${
                                    pestana === "listas"
                                        ? "bg-indigo-50 text-indigo-700"
                                        : "bg-slate-100 text-slate-600"
                                }`}>
                                    {listas.length}
                                </span>
                            </button>

                            <button
                                onClick={() => setPestana("traspasos")}
                                className={`cursor-pointer relative inline-flex items-center gap-2 border-b-2 px-1 py-4 text-sm font-semibold transition ${
                                    pestana === "traspasos"
                                        ? "border-indigo-600 text-indigo-700"
                                        : "border-transparent text-slate-500 hover:text-slate-800"
                                }`}
                            >
                                <ArrowLeftRight size={18} />
                                Traspasos
                            </button>
                        </nav>
                    </div>

                    {pestana === "listas" ? (
                        <div className="space-y-5 p-4 sm:p-6">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900">
                                        Listas del día
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-500">
                                        Consulta solicitudes y continúa el surtido de cada sucursal.
                                    </p>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    {filtros.map((opcion) => (
                                        <button
                                            key={opcion.value}
                                            onClick={() => setFiltro(opcion.value)}
                                            className={`cursor-pointer inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                                                filtro === opcion.value
                                                    ? "bg-indigo-600 text-white"
                                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                            }`}
                                        >
                                            {opcion.label}
                                            <span className={`rounded-md px-1.5 py-0.5 text-xs ${
                                                filtro === opcion.value
                                                    ? "bg-white/20 text-white"
                                                    : "bg-white text-slate-600"
                                            }`}>
                                                {opcion.count}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {loading ? (
                                <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 py-16">
                                    <RefreshCw className="animate-spin text-indigo-600" size={25} />
                                    <p className="mt-3 text-sm text-slate-500">
                                        Cargando listas...
                                    </p>
                                </div>
                            ) : listasFiltradas.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-slate-300 px-4 py-14 text-center">
                                    <ClipboardList size={30} className="mx-auto text-slate-400" />
                                    <h3 className="mt-3 font-semibold text-slate-800">
                                        No hay listas para mostrar
                                    </h3>
                                    <p className="mt-1 text-sm text-slate-500">
                                        Prueba con otro filtro o crea una nueva lista.
                                    </p>
                                    {esAdmin && (
                                        <button
                                            onClick={() => setModalNuevaLista(true)}
                                            className="cursor-pointer mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                                        >
                                            <Plus size={17} />
                                            Nueva lista
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
                                    {listasFiltradas.map((lista) => {
                                        const pendiente = lista.estado === "pendiente";
                                        const surtiendo = lista.estado === "surtiendo";

                                        const cantidadSolicitada = lista.detalle_lista.reduce(
                                            (total, producto) =>
                                                total + Number(producto.cantidad),
                                            0
                                        );

                                        const cantidadSurtida = lista.detalle_lista.reduce(
                                            (total, producto) =>
                                                total + Number(producto.cantidad_surtida),
                                            0
                                        );

                                        const progreso =
                                            cantidadSolicitada === 0
                                                ? 0
                                                : Math.round(
                                                    (cantidadSurtida / cantidadSolicitada) * 100
                                                );

                                        const estadoVisual = pendiente
                                            ? {
                                                texto: "Pendiente",
                                                clase: "bg-amber-50 text-amber-700 ring-amber-600/20",
                                                barra: "bg-amber-500",
                                                icono: <Clock3 size={15} />,
                                            }
                                            : surtiendo
                                                ? {
                                                    texto: "En proceso",
                                                    clase: "bg-blue-50 text-blue-700 ring-blue-600/20",
                                                    barra: "bg-blue-500",
                                                    icono: <RefreshCw size={15} />,
                                                }
                                                : {
                                                    texto: "Surtida",
                                                    clase: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
                                                    barra: "bg-emerald-500",
                                                    icono: <CheckCircle2 size={15} />,
                                                };

                                        return (
                                            <article
                                                key={lista.id}
                                                className="overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-md"
                                            >
                                                <div className={`h-1 ${estadoVisual.barra}`} />

                                                <div className="space-y-4 p-5">
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div className="flex min-w-0 items-start gap-3">
                                                            <div className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
                                                                <Store size={21} />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <h3 className="truncate font-bold text-slate-900">
                                                                    {lista.sucursal?.nombre ?? "Sucursal"}
                                                                </h3>
                                                                <p className="mt-1 text-xs text-slate-500">
                                                                    Lista #{String(lista.id).padStart(3, "0")}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${estadoVisual.clase}`}>
                                                            {estadoVisual.icono}
                                                            {estadoVisual.texto}
                                                        </span>
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-3">
                                                        <div className="rounded-lg bg-slate-50 p-3">
                                                            <p className="text-xs text-slate-500">
                                                                Productos
                                                            </p>
                                                            <p className="mt-1 text-xl font-bold text-slate-900">
                                                                {lista.detalle_lista?.length ?? 0}
                                                            </p>
                                                        </div>

                                                        <div className="rounded-lg bg-slate-50 p-3">
                                                            <p className="text-xs text-slate-500">
                                                                {surtiendo ? "Avance del surtido" : "Cantidad solicitada"}
                                                            </p>
                                                            <p className="mt-1 text-xl font-bold text-slate-900">
                                                                {surtiendo
                                                                    ? `${progreso}%`
                                                                    : cantidadSolicitada}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    {surtiendo && (
                                                        <div>
                                                            <div className="mb-1.5 flex justify-between text-xs text-slate-500">
                                                                <span>Progreso</span>
                                                                <span>
                                                                    {cantidadSurtida} de {cantidadSolicitada}
                                                                </span>
                                                            </div>
                                                            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                                                <div
                                                                    className="h-full rounded-full bg-blue-500 transition-[width] duration-700 ease-out"
                                                                    style={{ width: `${progreso}%` }}
                                                                />
                                                            </div>
                                                        </div>
                                                    )}

                                                    <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row">
                                                        {lista.estado !== "surtida" ? (
                                                            <>
                                                                <button
                                                                    onClick={() => {
                                                                        if (pendiente) {
                                                                            void iniciarSurtido(lista.id);
                                                                        } else {
                                                                            navigate(`/listas/surtido/${lista.id}`);
                                                                        }
                                                                    }}
                                                                    className="cursor-pointer flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                                                                >
                                                                    {pendiente
                                                                        ? "Iniciar surtido"
                                                                        : "Continuar surtido"}
                                                                </button>

                                                                <button
                                                                    onClick={() => capturarFaltantes(lista)}
                                                                    className="cursor-pointer flex-1 rounded-lg bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                                                                >
                                                                    Capturar faltantes
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <button
                                                                onClick={() =>
                                                                    navigate(`/listas/historialListas/detalleListaHist/${lista.id}`)
                                                                }
                                                                className="cursor-pointer w-full rounded-lg bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                                                            >
                                                                Ver detalle de lista
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </article>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="p-4 sm:p-6">
                            <TraspasosSucursal refreshKey={refreshTraspasos} />
                        </div>
                    )}
                </section>
            </div>
            
            {esAdmin && (
                <ModalNuevaLista
                    abierto={modalNuevaLista}
                    onClose={() => setModalNuevaLista(false)}
                    onCreada={() => {
                        void obtenerListas();
                    }}
                />
            )}
            <ModalNuevoTraspaso
                open={modalNuevoTraspaso}
                onClose={() => setModalNuevoTraspaso(false)}
                onCreate={() => {
                    setRefreshTraspasos((prev) => prev + 1);
                    setPestana("traspasos");
                }}
            />

            {listaParaCapturar && (
                <ModalClaveSucursal
                    abierto={true}
                    sucursalId={listaParaCapturar.sucursal.id}
                    nombreSucursal={listaParaCapturar.sucursal.nombre}
                    onClose={() => setListaParaCapturar(null)}
                    onValidada={() => {
                        const claveSesion = `listas_sucursal_autorizada_${listaParaCapturar.sucursal.id}`;

                        sessionStorage.setItem(claveSesion, "true");

                        navigate(`/listas/${listaParaCapturar.id}`);
                        setListaParaCapturar(null);
                    }}
                />
            )}
        </div>
    );
}
