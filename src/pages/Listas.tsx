import { useEffect, useState } from "react";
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
                detalle_lista(id)
            `)
            .eq("fecha", hoy)
            .order("id");
        if (!error && data) {
            setListas(data as Lista[]);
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
        const { error } = await supabase
            .from("listas")
            .update({
                estado:"surtiendo"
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

    const porcentaje =
        listas.length === 0
            ? 0
            : Math.round((listasSurtidas / listas.length) * 100);

    useEffect(() => {
        const cargar = async () => {
            await obtenerListas();
        };

        void cargar();
    }, []);


    return (
        <div className="min-h-screen bg-gray-100 p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-200">
                    <p className="text-gray-500 text-sm">
                        Avance del día
                    </p>

                    <h2 className="text-4xl font-bold text-blue-600 mt-2">
                        {porcentaje}%
                    </h2>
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
                    <div className="flex gap-3">
                        <button 
                            onClick={obtenerListas}
                            className="px-5 py-3 rounded-2xl bg-white border border-gray-300 hover:bg-gray-50 transition font-medium cursor-pointer">
                            Actualizar
                        </button>
                        <button 
                            onClick={() => setModalNuevaLista(true)}
                            className="px-5 py-3 rounded-2xl bg-blue-600 text-white hover:bg-blue-700 transition font-semibold shadow-lg cursor-pointer">
                            Nueva Lista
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
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-gray-800">Listas del día</h2>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setFiltro("pendiente")}
                                className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                                    filtro === "pendiente"
                                        ? "bg-yellow-100 text-yellow-700"
                                        : "bg-gray-200 text-gray-700"
                                }`}
                            >
                                Pendientes
                            </button>

                            <button
                                onClick={() => setFiltro("surtida")}
                                className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                                    filtro === "surtida"
                                        ? "bg-green-100 text-green-700"
                                        : "bg-gray-200 text-gray-700"
                                }`}
                            >
                                Surtidas
                            </button>
                                
                            <button
                                onClick={() => setFiltro("surtiendo")}
                                className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                                    filtro === "surtiendo"
                                        ? "bg-red-100 text-red-700"
                                        : "bg-gray-200 text-gray-700" 
                                }`}
                            >
                                Surtiendo    
                            </button>   

                            <button
                                onClick={() => setFiltro("todas")}
                                className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                                    filtro === "todas"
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
                            return (
                                <div
                                    key={lista.id}
                                    className="bg-white rounded-3xl shadow-md border-gray-200 overflow-hidden hover:shadow-xl transition-all duration-300"
                                >
                                    <div
                                        className={`h-2 w-full ${
                                            pendiente ? "bg-yellow-500" : surtiendo  ? "bg-blue-500" : "bg-green-500" 
                                        }`}
                                    />
                                    <div className="p-6 space-y-5">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <h3 className="text-2xl font-bold text-gray-800">
                                                    {lista.sucursal?.[0]?.nombre}
                                                </h3>
                                                <p className="text-sm text-gray-500 mt-1">
                                                    Lista #{lista.id}
                                                </p>
                                            </div>
                                            <span
                                                    className={`px-3 py-1 rounded-full text-xs font-bold ${ pendiente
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
                                                    Tipo
                                                </p>
                                                <h4 className="text-lg font-bold text-gray-800 mt-2">
                                                    {lista.creada_automaticamente
                                                        ? "Automática"
                                                        : "Manual"
                                                    }
                                                </h4>
                                            </div>
                                        </div>
                                        <div className="flex gap-3 pt-2">
                                            <button 
                                                className="flex-1 px-4 py-4 rounded-2xl bg-gray-100 hover:bg-gray-200 transition font-medium cursor-pointer"
                                                onClick={() => {
                                                    if (lista.estado === "pendiente") {
                                                        void iniciarSurtido(lista.id);
                                                        navigate(`/surtido/${lista.id}`);
                                                    } else {
                                                        navigate(`/surtido/${lista.id}`);
                                                    }
                                                }}
                                            >
                                                {lista.estado === "pendiente"
                                                    ? "Iniciar surtido"
                                                    : lista.estado === "surtiendo"
                                                    ? "Continuar surtiendo"
                                                    : "Ver surtido"
                                                }
                                            </button>                                                
                                            <button 
                                                onClick={() => navigate(`/listas/${lista.id}`)}
                                                className={`flex-1 px-4 py-3 rounded-2xl text-white font-semibold transition shadow-lg cursor-pointer ${
                                                pendiente
                                                    ? "bg-blue-600 hover:bg-blue-700"
                                                    : "bg-green-600 hover:bg-green-700"
                                            }`}>
                                                {pendiente ? "Capturar faltantes" : "Ver detalle"}
                                            </button>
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