import { useEffect, useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
import type { Lista } from "../types";
import { useNavigate } from "react-router-dom";
import { ArrowBigLeft, ArrowBigRight, ArrowLeft, Calendar, Eye, Package, RotateCcw, Search, Settings, Store } from "lucide-react";

export default function HistorialListas() {
    const [listas, setListas] = useState<Lista[]>([])
    const [loading, setLoading] = useState(false);
    const [busqueda, setBusqueda] = useState("");
    const [fechaInicio, setFechaInicio] = useState("");
    const [fechaFin, setFechaFin] = useState("");
    const [tipo, setTipo] = useState<"todas" | "manual" | "automatica">("todas");
    const [filtroRapido, setFiltroRapido] = useState<"hoy" | "7dias" | "mes" | null>(null);
    const [busquedaDebounce, setBusquedaDeubounce] = useState("");
    const [totalRegistros, setTotalRegistros] = useState(0);
    const [pagina, setPagina] = useState(1);
    const LIMITE = 50; 
    const totalPaginas = Math.ceil(totalRegistros / LIMITE);
    const desde = (pagina - 1) * LIMITE;
    const hasta = desde + LIMITE - 1;

    const navigate = useNavigate();

    useEffect(() => {
        const timer = setTimeout(() => {
            setBusquedaDeubounce(busqueda);
        }, 400);
        return () => clearTimeout(timer);
    }, [busqueda]);
    


    const obtenerListas = useCallback(async () => {
        
        setLoading(true);
        let query = supabase
            .from("listas")
            .select(`
                id,
                fecha,
                estado,
                creada_automaticamente,
                sucursal:sucursal_id!inner(nombre),
                detalle_lista(
                    id,
                    cantidad,
                    cantidad_surtida
                )    
            `, { count: "exact" });
        if (fechaInicio) {
            query = query.gte("fecha", fechaInicio);
        }
        if (fechaFin) {
            query = query.lte("fecha", fechaFin);
        }
        if (tipo === "manual") {
            query = query.eq("creada_automaticamente", false);
        }
        if (tipo === "automatica") {
            query = query.eq("creada_automaticamente", true);
        }
        
        const texto = busquedaDebounce.trim();

        if (texto !== "") {
            const numeroLista = Number(texto);

            if (!isNaN(numeroLista)) {
                query = query.eq("id", numeroLista);
            } else {
                query = query.eq("id", -1);
            }
        }
        query = query.order("fecha", {
            ascending: false,
        })
        
        .order("id", {
            ascending: false,
        })
        .range(desde, hasta)

        const { data, error, count } = await query;

        if (!error && data) {
            const listas = data as unknown as Lista[]; setListas(listas);
        }
        if (error) {
            console.error(error);
        }
        if (count !== null) {
            setTotalRegistros(count);
        }

        setLoading(false);
    }, [busquedaDebounce, fechaInicio, fechaFin, tipo, desde, hasta]);

    useEffect(() => {
        void obtenerListas();
    }, [obtenerListas]);

    const limpiarFiltros = () => {
        setBusqueda("");
        setFechaInicio("");
        setFechaFin("");
        setTipo("todas");
        setFiltroRapido(null);
        setPagina(1);
        setBusquedaDeubounce("");
    }

    const hayFiltros =
        busqueda ||
        fechaInicio ||
        fechaFin ||
        tipo !== "todas";

    const aplicarFiltroRapido = (tipo: "hoy" | "7dias" | "mes") => {
        const hoy = new Date();

        const formato = (fecha: Date) => fecha.toISOString().split("T")[0];

        if (tipo === "hoy") {
            setFiltroRapido("hoy")
            const fecha = formato(hoy);
            setPagina(1)
            setFechaInicio(fecha);
            setFechaFin(fecha);
        }
        if (tipo === "7dias") {
            setPagina(1)
            setFiltroRapido("7dias")
            const inicio = new Date();
            inicio.setDate(hoy.getDate() - 6);
            setFechaInicio(formato(inicio));
            setFechaFin(formato(hoy));
        }

        if (tipo === "mes") {
            setPagina(1);
            setFiltroRapido("mes")
            const inicio = new Date(
                hoy.getFullYear(),
                hoy.getMonth(),
                1
            );
            setFechaInicio(formato(inicio));
            setFechaFin(formato(hoy));
        }
    };



    return (
        <div className="min-h-screen bg-slate-50 p-1 sm:p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-gray-200">
                    <div className="flex flex-col sm:flex-row sm:gap-5">
                        <div className="">
                            <button
                                onClick={() => navigate("/listas")}
                                className="flex items-center gap-2 text-gray-500 hover:text-blue-600 transition cursor-pointer mb-3"
                            >
                                <ArrowLeft size={18} />
                                Volver

                            </button>
                            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-blue-100 flex items-center justify-center shrink-0">

                                <Package size={34} className="text-blue-600 sm:w-10.5 sm:h-10.5" />

                            </div>
                        </div>
                        <div>

                            <h1 className="mt-2 sm:mt-4 text-2xl sm:text-4xl font-bold text-gray-800">
                                Historial de listas
                            </h1>

                            <p className="text-gray-500 mt-2">
                                Consulta listas anteriores y revisa toda la información registrada
                            </p>
                            <div className="mt-5 flex items-center justify-between">
                                <span className="inline-flex items-center rounded-full bg-blue-50 text-blue-700 px-4 py-2 text-sm  font-semibold">
                                    {totalRegistros} Listas encontradas
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-6">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold text-gray-800">
                            Filtros
                        </h3>
                        {hayFiltros && (
                            <button
                                className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-red-600 hover:bg-red-100 cursor-pointer transition" onClick={limpiarFiltros}
                            >
                                <RotateCcw />
                                Limpiar filtros
                            </button>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                            Buscar lista
                        </label>
                        <div className="relative">
                            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Buscar por número de lista..."
                                value={busqueda}
                                onChange={(e) => { setBusqueda(e.target.value); setPagina(1);}}
                                className="w-full rounded-2xl border border-gray-200 pl-11 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white transition-all duration-200 shadow-sm focus:shadow-md"
                            />
                        </div>
                    </div>
                    <div>
                        
                        <div className="flex items-center gap-2 mb-3">
                            <Calendar size={18}/>
                            <h4 className="font-semibold text-gray-700">Rango de Fechas</h4>
                        </div>
                        <div className="flex flex-wrap gap-2 mb-5">
                            <button
                                onClick={() => {aplicarFiltroRapido("hoy"); setPagina(1);}}
                                className={`px-4 py-2 rounded-xl transition ${filtroRapido==="hoy" ? "bg-blue-600 text-white border-blue-600" : "bg-white border-gray-200 hover:bg-blue-50" }`}
                            >
                                Hoy
                            </button>
                            <button
                                onClick={() => {aplicarFiltroRapido("7dias"); setPagina(1);}}
                                className={`px-4 py-2 rounded-xl transition ${filtroRapido==="7dias" ? "bg-blue-600 text-white border-blue-600" : "bg-white border-gray-200 hover:bg-blue-50" }`}
                            >
                                Últimos 7 días
                            </button>
                            <button
                                onClick={() => {aplicarFiltroRapido("mes"); setPagina(1);}}
                                className={`px-4 py-2 rounded-xl transition ${filtroRapido==="mes" ? "bg-blue-600 text-white border-blue-600" : "bg-white border-gray-200 hover:bg-blue-50" }`}
                            >
                                Este mes
                            </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm text-gray-500 mb-1">Desde</label>
                                <input
                                    type="date"
                                    value={fechaInicio}
                                    onChange={(e) => { setFiltroRapido(null); setFechaInicio(e.target.value); setPagina(1);}}
                                    className="w-full rounded-2xl border border-gray-200 px-4 py-3 bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm text-gray-500 mb-1">Hasta</label>
                                <input
                                    type="date"
                                    value={fechaFin}
                                    onChange={(e) => { setFiltroRapido(null); setFechaFin(e.target.value); setPagina(1);}}
                                    className="w-full rounded-2xl border border-gray-200 px-4 py-3 bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                                />
                            </div>
                        </div>
                    </div>
                    <div className="max-w-sm">
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Tipo de lista</label>
                        <select
                            value={tipo}
                            onChange={(e) => {setTipo(e.target.value as "todas" | "manual" | "automatica"); setPagina(1);}}
                            className="w-full rounded-2xl border border-gray-200 px-4 py-3 bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                        >
                            <option value="todas">Todas</option>
                            <option value="manual">Manuales</option>
                            <option value="automatica">Automáticas</option>
                        </select>
                    </div>
                    

                </div>
                <div>
                    <div className="sm:flex items-center justify-between mb-4">
                        <h2 className="mb-1 text-xl font-bold text-gray-800">Últimas listas registradas</h2>
                    </div>
                    {loading ? (
                        <div>
                            {Array.from({ length: 6 }).map((_, index) => (
                                <div
                                    key={index}
                                    className="bg-white rounded-3xl border border-gray-200 p-6 animate-pulse"
                                >
                                    <div className="h-2 bg-gray-200 rounded-full mb-6"></div>
                                    <div className="flex justify-between">
                                        <div className="space-y-3 flex-1">
                                            <div className="h-6 w-40 bg-gray-200 rounded"></div>
                                            <div className="h-3 w-20 bg-gray-200 rounded"></div>
                                        </div>
                                        <div className="h-6 w-20 bg-gray-200 rounded-full"></div>
                                    </div>
                                    <div className="space-y-3 mt-6">
                                        <div className="h-4 w-32 bg-gray-200 rounded"></div>
                                        <div className="h-4 w-36 bg-gray-200 rounded"></div>
                                        <div className="h-4 w-28 bg-gray-200 rounded"></div>
                                    </div>
                                    <div className="mt-8 h-12 bg-gray-200 rounded-2xl"></div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                            {listas.length === 0 && (
                                <div className="bg-white rounded-3xl p-10 text-center shadow-sm">
                                    <h3 className="text-lg font-semibold text-gray-700">
                                        No hay listas
                                    </h3>
                                    <p className="text-gray-500 mt-2">
                                        No existen listas para mostrar con el filtro seleccionado.
                                    </p>
                                </div>
                            )}
                            {listas.map((lista) => {
                                const pendiente = lista.estado === "pendiente";
                                const surtiendo = lista.estado === "surtiendo";
                                return (
                                    <div
                                        key={lista.id}
                                        className="group bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-2xl hover:-translate-y-1 transform transition-all duration-300"
                                    >
                                        <div
                                            className={`h-2 w-full transition-all duration-300 ${pendiente ? "bg-yellow-500" : surtiendo ? "bg-blue-500" : "bg-green-500"
                                                }`}
                                        />
                                        <div className="p-6 space-y-5">
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <div className="flex items-center gap-3 text-gray-800 mb-1">
                                                        <Store size={22} />
                                                        <h3 className="text-xl font-bold text-gray-800">
                                                            {lista.sucursal?.nombre}
                                                        </h3>
                                                    </div>
                                                    <span className="text-xs font-semibold tracking-wider text-gray-400">
                                                        LISTA #{String(lista.id).padStart(3, "0")}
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

                                            <div className="space-y-3">
                                                <div className="flex items-center gap-3 text-gray-600">
                                                    <Package size={18} />
                                                    <span>{lista.detalle_lista.length} productos</span>
                                                </div>
                                                <div className="flex items-center gap-3 text-gray-600">
                                                    <Calendar size={18} />
                                                    <span>
                                                        {new Date(lista.fecha).toLocaleDateString("es-MX", {
                                                            day: "numeric",
                                                            month: "short",
                                                            year: "numeric"
                                                        })}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-3 text-gray-600">
                                                    <Settings size={18} />
                                                    <span>{lista.creada_automaticamente ? "Lista automática" : "Lista manual"}</span>
                                                </div>
                                            </div>
                                            <div className="flex flex-col sm:flex-row gap-3 pt-2">
                                                <button
                                                    onClick={() => navigate(`/listas/${lista.id}`)}
                                                    className="w-full flex items-center justify-center  gap-2 rounded-2xl bg-blue-600 hover:bg-blue-700 hover:shadow-lg active:scale-[0.98] cursor-pointer py-3 font-semibold text-white transition">
                                                    <Eye size={18} />
                                                    Ver detalle
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}

                        </div>
                        
                    )}
                    <div>
                        {totalPaginas > 1 && (
                            <div className="flex justify-center items-center gap-4 mt-8">
                                <button
                                    disabled={pagina === 1}
                                    onClick={() => setPagina((p) => p - 1)}
                                    className="flex gap-1 px-4 py-2 rounded-xl border disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 cursor-pointer"
                                >
                                    <ArrowBigLeft/>
                                    Anterior
                                </button>
                                <span className="font-semibold text-gray-700">
                                    Página {pagina} de {totalPaginas}
                                </span>
                                <button
                                    disabled={pagina === totalPaginas}
                                    onClick={() => setPagina((p) => p + 1)}
                                    className="flex gap-1 px-4 py-2 rounded-xl border disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 cursor-pointer"
                                >
                                    
                                    Siguiente
                                    <ArrowBigRight/>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}