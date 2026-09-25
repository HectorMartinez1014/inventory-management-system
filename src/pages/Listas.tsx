import { useEffect, useState, useRef } from "react";
import { supabase } from "../lib/supabase";
import type { Lista } from "../types";
import { useNavigate } from "react-router-dom";
import ModalNuevaLista from "../components/modalNuevaLista";

export default function Listas() {
    const [listas, setListas] = useState<Lista[]>([])
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const obtenerListas = async () => {
        setLoading(true);
        const hoy = new Date().toLocaleDateString("en-CA");

        const { data, error } = await supabase
            .from("listas")
            .select(`
                id,
                fecha,
                estado,
                creada_automaticamente,
                sucursal: sucursal_id(nombre),
                detalle_lista(
                    id,
                    cantidad,
                    cantidad_surtida
                )
            `)
            .eq("fecha", hoy)
            .order("id");
        if (!error && data) {
            const listas = data as unknown as Lista[];
            setListas(listas);

        } else {
            console.log(error);
        }
        setLoading(false);
    };

    const listasPendientes = listas.filter((l) => l.estado === "pendiente").length;
    const listasSurtidas = listas.filter((l) => l.estado === "surtida").length;
    const listasSurtiendo = listas.filter((l) => l.estado === "surtiendo").length;
    const [filtro, setFiltro] = useState<"todas" | "pendiente" | "surtida" | "surtiendo">("todas");
    const [modalNuevaLista, setModalNuevaLista] = useState(false);

    const iniciarSurtido = async (listaId: number) => {
        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
            console.error("No hay usuario autenticado")
            return;
        }

        const { error } = await supabase
            .from("listas")
            .update({
                estado: "surtiendo",
                surtido_iniciado_en: new Date().toISOString(),
                surtido_iniciado_por: user.id
            })
            .eq("id", listaId);
        if (error) {
            console.error(error);
            return;
        }
        navigate(`/surtido/${listaId}`)
    };

    const listasFiltradas = listas.filter((lista) => {
        if (filtro === "todas") return true;
        return lista.estado === filtro;
    });

    const progresoTotal = listas.reduce((total, lista) => {
        switch (lista.estado) {
            case "pendiente":
                return total;
            case "surtiendo":
                return total + 0.5;
            case "surtida":
                return total + 1;
            default:
                return total;
        }
    }, 0);

    const porcentaje =
        listas.length === 0
            ? 0
            : Math.round((progresoTotal / listas.length) * 100);

    const actualizarRef = useRef<
        ReturnType<typeof setTimeout> | null
    >(null);


    useEffect(() => {
        if (actualizarRef.current) {
            clearTimeout(actualizarRef.current);
        }

        actualizarRef.current = setTimeout(() => {
            void obtenerListas();
        }, 300);
        const channel = supabase
            .channel("listas-tiempo-real")
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "listas",
                },
                (payload) => {
                    console.log("Cambio listas", payload);
                    if (actualizarRef.current) {
                        clearTimeout(actualizarRef.current);
                    }

                    actualizarRef.current = setTimeout(() => {
                        void obtenerListas();
                    }, 300);
                }
            )
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "detalle_lista",
                },
                (payload) => {
                    console.log("Cambio detalle", payload);
                    if (actualizarRef.current) {
                        clearTimeout(actualizarRef.current);
                    }

                    actualizarRef.current = setTimeout(() => {
                        void obtenerListas();
                    }, 300);
                }
            )
            .subscribe((status) => {
                console.log(status);
            });
        return () => {
            void supabase.removeChannel(channel);
        };
    }, []);


    return (
        <div className="min-h-screen bg-slate-50 p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-200">
                    <p className="text-gray-500 text-sm">
                        Avance del día
                    </p>
                    <div className="flex items-end gap-3 mt-2">
                        <h2 className="text-5xl font-bold text-blue-600 mt-2">
                            {porcentaje}%
                        </h2>
                        <p className="text-gray-500 mb-2">
                            {listasSurtidas} de {listas.length} listas completadas
                        </p>
                    </div>
                    <div className="mt-5 h-3 bg-gray-200 rounded-full overflow-hidden">
                        <div
                            className="bg-blue-600 h-full transition-all duration-500"
                            style={{ width: `${porcentaje}%` }}
                        />
                    </div>
                </div>
                <div className="bg-white rounded-3xl shadow-sm border border-gray-200 p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">
                            Listas de surtido
                        </h1>
                        <p className="text-gray-500 mt-1">
                            {new Date().toLocaleDateString("es-MX", {
                                weekday: "long",
                                day: "numeric",
                                month: "long",
                                year: "numeric"
                            })}
                        </p>
                        <p className="text-gray-500 mt-1">Control diario de faltantes y surtido de sucursales</p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3">
                        <button
                            onClick={() => setModalNuevaLista(true)}
                            className="w-full sm:w-auto px-5 py-4 rounded-2xl bg-blue-600 text-white hover:bg-blue-700 transition font-semibold shadow-lg cursor-pointer">
                            Nueva Lista
                        </button>
                        <button
                            className="w-full sm:w-auto px-5 py-4 rounded-2xl bg-orange-400 text-white hover:bg-orange-600 transition font-semibold shadow-lg cursor-pointer"
                            onClick={() => navigate(`../listas/historialListas`)}
                        >
                            Historial
                        </button>
                    </div>
                </div>
                {loading ? (
                    <div className="bg-white rounded-3xl p-10 text-center shadow-sm">
                        <p className="text-gray-500">Cargando listas...</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-200">
                            <p className="text-gray-500 text-sm">
                                Listas pendientes
                            </p>
                            <h2 className="text-4xl font-bold text-yellow-600 mt-2">{listasPendientes}</h2>
                        </div>
                        <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-200">
                            <p className="text-gray-500 text-sm">Listas Surtidas</p>
                            <h2 className="text-4xl font-bold text-green-600 mt-2">{listasSurtidas}</h2>
                        </div>
                        <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-200">
                            <p className="text-gray-500 text-sm">Listas surtiendo</p>
                            <h2 className="text-4xl font-bold text-blue-600 mt-2">{listasSurtiendo}</h2>
                        </div>
                    </div>
                )}
                <div>
                    <div className="sm:flex items-center justify-between mb-4">
                        <h2 className="mb-1 text-xl font-bold text-gray-800">Listas del día</h2>
                        <div className="flex overflow-x-auto whitespace-nowrap pb-2 gap-2">
                            <button
                                onClick={() => setFiltro("pendiente")}
                                className={`cursor-pointer px-4 py-2 rounded-xl text-sm font-medium transition ${filtro === "pendiente"
                                        ? "bg-yellow-100 text-yellow-700"
                                        : "bg-gray-200 text-gray-700"
                                    }`}
                            >
                                Pendientes
                            </button>

                            <button
                                onClick={() => setFiltro("surtida")}
                                className={`cursor-pointer px-4 py-2 rounded-xl text-sm font-medium transition ${filtro === "surtida"
                                        ? "bg-green-100 text-green-700"
                                        : "bg-gray-200 text-gray-700"
                                    }`}
                            >
                                Surtidas
                            </button>

                            <button
                                onClick={() => setFiltro("surtiendo")}
                                className={`cursor-pointer px-4 py-2 rounded-xl text-sm font-medium transition ${filtro === "surtiendo"
                                        ? "bg-red-100 text-red-700"
                                        : "bg-gray-200 text-gray-700"
                                    }`}
                            >
                                Surtiendo
                            </button>

                            <button
                                onClick={() => setFiltro("todas")}
                                className={`cursor-pointer px-4 py-2 rounded-xl text-sm font-medium transition ${filtro === "todas"
                                        ? "bg-blue-100 text-blue-700"
                                        : "bg-gray-200 text-gray-700"
                                    }`}
                            >
                                Todas
                            </button>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                        {listasFiltradas.length === 0 && (
                            <div className="bg-white rounded-3xl p-10 text-center shadow-sm">
                                <h3 className="text-lg font-semibold text-gray-700">
                                    No hay listas
                                </h3>
                                <p className="text-gray-500 mt-2">
                                    No existen listas para mostrar con el filtro seleccionado.
                                </p>
                            </div>
                        )}
                        {listasFiltradas.map((lista) => {
                            const pendiente = lista.estado === "pendiente";
                            const surtiendo = lista.estado === "surtiendo";
                            const cantidadSolicitada = lista.detalle_lista.reduce(
                                (total, producto) => total + Number(producto.cantidad), 0
                            );
                            const cantidadSurtida = lista.detalle_lista.reduce(
                                (total, producto) => total + Number(producto.cantidad_surtida), 0
                            );

                            const progreso =
                                cantidadSolicitada === 0
                                    ? 0
                                    : Math.round((cantidadSurtida / cantidadSolicitada) * 100);

                            return (
                                <div
                                    key={lista.id}
                                    className="bg-white rounded-3xl shadow-md border-gray-200 overflow-hidden hover:shadow-xl hover:-translate-y-1 transform transition-all duration-300"
                                >
                                    <div
                                        className={`h-2 w-full ${pendiente ? "bg-yellow-500" : surtiendo ? "bg-blue-500" : "bg-green-500"
                                            }`}
                                    />
                                    <div className="p-6 space-y-5">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <h3 className="text-2xl font-bold text-gray-800">
                                                    {lista.sucursal?.nombre}
                                                </h3>
                                                <span className="text-xs px-2 py-1 bg-gray-100 rounded-full">
                                                    #{String(lista.id).padStart(3, "0")}
                                                </span>
                                            </div>
                                            <span
                                                className={`px-3 py-1 rounded-full text-xs font-bold ${pendiente
                                                    ? "bg-yellow-100 text-yellow-700"
                                                    : surtiendo
                                                        ? "bg-blue-100 text-blue-700"

                                                        : "bg-green-100 text-green-700"
                                                    }`}
                                            >
                                                {pendiente ? "Pendiente" : surtiendo ? "Surtiendo" : "Surtida"}
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                                                <p className="text-xs text-gray-500 uppercase tracking-wide">
                                                    Productos
                                                </p>
                                                <h4 className="text-3xl font-bold text-gray-800 mt-2">
                                                    {lista.detalle_lista?.length}
                                                </h4>
                                            </div>
                                            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                                                <p className="text-xs text-gray-500 uppercase tracking-wide">
                                                    Progreso del surtido
                                                </p>
                                                {surtiendo && (
                                                    <div className="space-y-2">

                                                        <div className="flex justify-between items-center">

                                                            <p className="text-sm font-semibold text-blue-700">
                                                                {progreso}%
                                                            </p>

                                                        </div>

                                                        <div className="w-full h-2 rounded-full bg-gray-200 overflow-hidden">

                                                            <div
                                                                className="h-full bg-blue-600 transition-all duration-500"
                                                                style={{
                                                                    width: `${progreso}%`
                                                                }}
                                                            />

                                                        </div>

                                                        <p className="text-xs text-gray-500">
                                                            {cantidadSurtida} de {cantidadSolicitada} productos surtidos
                                                        </p>

                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex flex-col sm:flex-row gap-3 pt-2">
                                            {lista.estado !== "surtida" ? (
                                                <>
                                                    <button
                                                        className="flex-1 px-4 py-4 rounded-2xl bg-gray-100 hover:bg-gray-200 transition font-medium cursor-pointer"
                                                        onClick={() => {
                                                            if (lista.estado === "pendiente") {
                                                                void iniciarSurtido(lista.id);

                                                            } else {
                                                                navigate(`/surtido/${lista.id}`);
                                                            }
                                                        }}
                                                    >
                                                        {lista.estado === "pendiente"
                                                            ? "Iniciar surtido"
                                                            : "Continuar surtiendo"
                                                        }
                                                    </button>
                                                    <button
                                                        onClick={() => navigate(`/listas/${lista.id}`)}
                                                        className="flex-1 px-4 py-3 rounded-2xl text-white font-semibold transition shadow-lg cursor-pointer bg-blue-600 hover:bg-blue-700"
                                                    >
                                                        Capturar faltantes
                                                    </button>
                                                </>
                                            ) : (
                                                <button
                                                    onClick={() => navigate(`/listas/historialListas/detalleListaHist/${lista.id}`)}
                                                    className="w-full px-4 py-4 rounded-2xl bg-green-600 hover:bg-green-700 text-white font-semibold transition shadow-lg cursor-pointer"
                                                >
                                                    Ver detalle de lista
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )
                        })}

                    </div>
                </div>
            </div>
            <ModalNuevaLista
                abierto={modalNuevaLista}
                onClose={() => setModalNuevaLista(false)}
                onCreada={() => {
                    void obtenerListas();
                }}
            />
        </div>
    )
}