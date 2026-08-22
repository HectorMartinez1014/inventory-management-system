import { useCallback, useEffect, useState } from "react"
import { X, History, ArrowDownToLine, ArrowUpFromLine, Search, ArrowDown, ArrowUp, Package } from "lucide-react"
import toast from "react-hot-toast"
import { supabase } from "../lib/supabase"
import type { HistorialMovimiento } from "../types/historialMovimiento"

type Props = {
    open: boolean;
    onClose: () => void;
}

export default function ModalHistorialMovimientos({ open, onClose }: Props) {
    const [movimientos, setMovimientos] = useState<HistorialMovimiento[]>([]);
    const [cargando, setCargando] = useState(false);
    const [cargandoMas, setCargandoMas] = useState(false);
    const [busqueda, setBusqueda] = useState("");
    const [filtroOrigen, setFiltroOrigen] = useState<"todos" | "bodega" | "compra" | "lista">("todos");
    const [hayMas, setHayMas] = useState(false);
    const [pagina, setPagina] = useState(0);
    const [busquedaDebounced, setBusquedaDebounced] = useState("");
    const [buscando, setBuscando] = useState(false);
    const LIMITE_PAGINA = 20;
    const [fechaInicio, setFechaInicio] = useState("");
    const [fechaFin, setFechaFin] = useState("");
    const [filtroFecha, setFiltroFecha] = useState<"todos" | "hoy" | "ayer" | "semana" | "mes" | "personalizado">("todos");
    const [resumen, setResumen] = useState({total: 0, entradas: 0, salidas: 0, productos: 0,});

    const cargarMovimientos = useCallback(async (
        paginaActual: number,
        agregar = false
    ) => {
        const textoBusqueda = busquedaDebounced.toLowerCase();
        const hayBusqueda = textoBusqueda.length > 0;

        if (hayBusqueda) {
            setBuscando(true);
        } else if (agregar) {
            setCargandoMas(true);
        } else {
            setCargando(true);
        }

        let query = supabase
            .from("movimientos_inventario")
            .select(`
                id,
                tipo,
                origen,
                cantidad,
                signo_ajuste,
                observaciones,
                created_at,
                producto:productos!inner (
                    id,
                    nombre,
                    codigo_barras,
                    unidad_stock
                ),
                usuario:usuarios (
                    nombre
                )
            `, { count: "exact" })
            .eq("sucursal_id", 1)
            .order("created_at", { ascending: false });


        if (filtroOrigen !== "todos") {
            query = query.eq("origen", filtroOrigen);
        }

        if (fechaInicio) {
            query = query.gte(
                "created_at",
                `${fechaInicio}T00:00:00`
            );
        }

        if (fechaFin) {
            query = query.lte(
                "created_at",
                `${fechaFin}T23:59:59.999`
            );
        }

        if (hayBusqueda) {
            query = query
                .or(
                    `nombre.ilike.%${textoBusqueda}%,codigo_barras.ilike.%${textoBusqueda}%`,
                    {
                        foreignTable: "productos",
                    }
                )
                .limit(50);
        } else {
            const desde = paginaActual * LIMITE_PAGINA;
            const hasta = desde + LIMITE_PAGINA - 1;

            query = query.range(desde, hasta);
        }

        const { data, error, count } = await query;

        if (error) {
            console.error(
                "Error al cargar historial de movimientos:",
                error
            );

            toast.error("Error al cargar historial de movimientos");

            if (!agregar) {
                setMovimientos([]);
            }

            setCargando(false);
            setCargandoMas(false);
            setBuscando(false);

            return;
        }

        const movimientosPagina = data ?? [];


        const movimientosFormateados = movimientosPagina.map(
            (movimiento) => {
                const producto = Array.isArray(movimiento.producto)
                    ? movimiento.producto[0]
                    : movimiento.producto;

                const usuario = Array.isArray(movimiento.usuario)
                    ? movimiento.usuario[0]
                    : movimiento.usuario;

                return {
                    id: movimiento.id,
                    tipo: movimiento.tipo,
                    origen: movimiento.origen,
                    cantidad: movimiento.cantidad,
                    signo_ajuste: movimiento.signo_ajuste,
                    observaciones: movimiento.observaciones,
                    created_at: movimiento.created_at,

                    producto: producto
                        ? {
                            id: producto.id,
                            nombre: producto.nombre,
                            codigo_barras:
                                producto.codigo_barras ?? null,
                            unidad_stock: producto.unidad_stock,
                        }
                        : null,

                    usuario: usuario
                        ? {
                            nombre: usuario.nombre,
                        }
                        : null,
                };
            }
        ) as HistorialMovimiento[];

        if (agregar) {
            setMovimientos((actuales) => [
                ...actuales,
                ...movimientosFormateados,
            ]);
        } else {
            setMovimientos(movimientosFormateados);
        }

        setHayMas(
            !hayBusqueda &&
            (paginaActual + 1) * LIMITE_PAGINA < (count ?? 0)
        );

        setCargando(false);
        setCargandoMas(false);
        setBuscando(false);
    }, [filtroOrigen, busquedaDebounced, fechaInicio, fechaFin]);

    const cargarResumen = useCallback(async () => {
        const { data, error } = await supabase.rpc(
            "obtener_resumen_movimientos",
            {
                p_sucursal_id: 1,
                p_origen: filtroOrigen,
                p_busqueda: busquedaDebounced.toLowerCase(),
                p_fecha_inicio: fechaInicio || null,
                p_fecha_fin: fechaFin || null,
            }
        );

        if (error) {
            console.error(
                "Error al cargar resumen de movimientos:",
                error
            );

            toast.error("Error al cargar resumen de movimientos");
            return;
        }

        const resultado = data?.[0];

        if (!resultado) {
            setResumen({
                total: 0,
                entradas: 0,
                salidas: 0,
                productos: 0,
            });

            return;
        }

        setResumen({
            total: Number(resultado.total),
            entradas: Number(resultado.entradas),
            salidas: Number(resultado.salidas),
            productos: Number(resultado.productos),
        });
    }, [
        filtroOrigen,
        busquedaDebounced,
        fechaInicio,
        fechaFin,
    ]);

    const cargarMasMovimientos = () => {
        if (cargandoMas || !hayMas) return;
        const siguientePagina = pagina + 1; setPagina(siguientePagina);
        void cargarMovimientos(siguientePagina, true);
    };

    const obtenerTextoMovimiento = (movimiento: HistorialMovimiento) => {
        if (movimiento.tipo === "ajuste") {
            return movimiento.signo_ajuste === -1
                ? "Ajuste de salida"
                : "Ajuste de entrada";
        }
        return movimiento.tipo === "entrada"
            ? "Entrada"
            : "Salida";
    };

    const obtenerTextoOrigen = (origen: string) => {
        const origenes: Record<string, string> = {
            bodega: "Ajuste manual",
            compra: "Compra",
            lista: "Lista surtida",
        };
        return origenes[origen] ?? origen;
    }
    const aplicarFiltroFecha = (
        filtro: "todos" | "hoy" | "ayer" | "semana" | "mes" | "personalizado"
    ) => {
        setFiltroFecha(filtro);

        if (filtro === "personalizado") {
            return;
        }

        if (filtro === "todos") {
            setFechaInicio("");
            setFechaFin("");
            return;
        }

        const hoy = new Date();

        const formatearFecha = (fecha: Date) => {
            const year = fecha.getFullYear();
            const month = String(fecha.getMonth() + 1).padStart(2, "0");
            const day = String(fecha.getDate()).padStart(2, "0");

            return `${year}-${month}-${day}`;
        };

        if (filtro === "hoy") {
            const fecha = formatearFecha(hoy);

            setFechaInicio(fecha);
            setFechaFin(fecha);
            return;
        }

        if (filtro === "ayer") {
            const ayer = new Date(hoy);
            ayer.setDate(hoy.getDate() - 1);

            const fecha = formatearFecha(ayer);

            setFechaInicio(fecha);
            setFechaFin(fecha);
            return;
        }

        if (filtro === "semana") {
            const inicioSemana = new Date(hoy);
            const dia = hoy.getDay();

            const diferencia = dia === 0 ? 6 : dia - 1;

            inicioSemana.setDate(hoy.getDate() - diferencia);

            setFechaInicio(formatearFecha(inicioSemana));
            setFechaFin(formatearFecha(hoy));
            return;
        }

        if (filtro === "mes") {
            const inicioMes = new Date(
                hoy.getFullYear(),
                hoy.getMonth(),
                1
            );

            setFechaInicio(formatearFecha(inicioMes));
            setFechaFin(formatearFecha(hoy));
        }
    };

    useEffect(() => {
        const timeout = setTimeout(() => {
            setBusquedaDebounced(busqueda.trim());
        }, 400);
        return () => clearTimeout(timeout);
    }, [busqueda]);

    useEffect(() => {
        if (!open) {
            return;
        }
        setPagina(0);
        void cargarMovimientos(0);
        void cargarResumen();
    }, [open, cargarMovimientos, cargarResumen]);


    if (!open) return null;


    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100">
                            <History size={20} className="text-gray-600" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-900">
                                Historial de movimientos
                            </h2>
                            <p className="text-sm text-gray-500">
                                Entradas, salidas y ajustes de inventario
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
                    >
                        <X size={20} />
                    </button>
                </div>
                <div className="border-b border-gray-100 px-5 py-4">
                    <div className="flex flex-col gap-3">
                        <div className="flex flex-col gap-3 md:flex-row">
                            <div className="relative flex-1">
                                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input
                                    type="text"
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                    placeholder="Buscar producto..."
                                    className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            <select
                                value={filtroOrigen}
                                onChange={(e) => {
                                    setFiltroOrigen(
                                        e.target.value as
                                        | "todos"
                                        | "bodega"
                                        | "compra"
                                        | "lista"
                                    )
                                }}
                                className="cursor-pointer rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="todos">Todos los movimientos</option>
                                <option value="bodega">Ajustes</option>
                                <option value="compra">Compras</option>
                                <option value="lista">Listas surtidas</option>
                            </select>
                        </div>
                        <div className="flex justify-between">
                            <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => aplicarFiltroFecha("todos")}
                                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                                    filtroFecha === "todos"
                                        ? "bg-blue-600 text-white"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200" 
                                }`}
                            >
                                Todo
                            </button>
                            <button
                                type="button"
                                onClick={() => aplicarFiltroFecha("hoy")}
                                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                                    filtroFecha === "hoy"
                                        ? "bg-blue-600 text-white"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200" 
                                }`}
                            >
                                Hoy
                            </button>
                            <button
                                type="button"
                                onClick={() => aplicarFiltroFecha("ayer")}
                                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                                    filtroFecha === "ayer"
                                        ? "bg-blue-600 text-white"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200" 
                                }`}
                            >
                                Ayer
                            </button>
                            <button
                                type="button"
                                onClick={() => aplicarFiltroFecha("semana")}
                                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                                    filtroFecha === "semana"
                                        ? "bg-blue-600 text-white"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200" 
                                }`}
                            >
                                Esta semana
                            </button>
                            <button
                                type="button"
                                onClick={() => aplicarFiltroFecha("mes")}
                                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                                    filtroFecha === "mes"
                                        ? "bg-blue-600 text-white"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200" 
                                }`}
                            >
                                Este mes
                            </button>
                            <button
                                type="button"
                                onClick={() => aplicarFiltroFecha("personalizado")}
                                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                                    filtroFecha === "personalizado"
                                        ? "bg-blue-600 text-white"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200" 
                                }`}
                            >
                                Persolalizado
                            </button>

                            {filtroFecha === "personalizado" && (
                                <>
                                    <input
                                        type="date"
                                        value={fechaInicio}
                                        onChange={(e) => {
                                            setFechaInicio(e.target.value);
                                            setFiltroFecha("personalizado");
                                        }}
                                        className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                                    />

                                    <span className="text-sm text-gray-400">
                                        —
                                    </span>

                                    <input
                                        type="date"
                                        value={fechaFin}
                                        onChange={(e) => {
                                            setFechaFin(e.target.value);
                                            setFiltroFecha("personalizado");
                                        }}
                                        className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                                    />
                                </>
                            )}
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setBusqueda("");
                                    setFiltroOrigen("todos");
                                    setFiltroFecha("todos");
                                    setFechaInicio("");
                                    setFechaFin("");
                                }}
                                className="rounded-lg px-3 py-2 text-sm font-medium text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
                            >
                                Limpiar filtros
                            </button>
                        </div>
                    </div>
                </div>
                <div className="overflow-y-auto">
                    <div className="grid grid-cols-2 gap-3 border-b border-gray-100 bg-gray-50 px-5 py-4 md:grid-cols-4">
                        <div className="rounded-xl border border-gray-200 bg-white p-3">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-medium text-gray-500">
                                        Movimientos
                                    </p>
                                    <p className="mt-1 text-xl font-bold text-gray-900">
                                        {resumen.total}
                                    </p>
                                </div>
                                <div className="rounded-lg bg-gray-100 p-2">
                                    <History size={18} className="text-gray-600"/>
                                </div>
                            </div>
                        </div>
                        <div className="rounded-xl border border-gray-200 bg-white p-3">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-medium text-gray-500">
                                        Entradas
                                    </p>
                                
                                    <p className="mt-1 text-xl font-bold text-gray-900">
                                        {resumen.entradas}
                                    </p>
                                </div>
                                <div className="rounded-lg bg-gray-100 p-2">
                                    <ArrowDown size={18} className="text-gray-600"/>
                                </div>
                            </div>    
                        </div>
                        <div className="rounded-xl border border-gray-200 bg-white p-3">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-medium text-gray-500">
                                        Salidas
                                    </p>
                                    <p className="mt-1 text-xl font-bold text-gray-900">
                                        {resumen.salidas}
                                    </p>
                                </div>
                                <div className="rounded-lg bg-gray-100 p-2">
                                    <ArrowUp size={18} className="text-gray-600"/>
                                </div>
                            </div>
                        </div>
                        <div className="rounded-xl border border-gray-200 bg-white p-3">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-medium text-gray-500">
                                        Productos
                                    </p>
                                    <p className="mt-1 text-xl font-bold text-gray-900">
                                        {resumen.productos}
                                    </p>
                                </div>
                                <div className="rounded-lg bg-gray-100 p-2">
                                    <Package size={18} className="text-gray-600"/>
                                </div>
                            </div>
                        </div>
                    </div>
                    {cargando || buscando ? (
                        <div className="flex justify-center py-12">
                            <p className="text-sm text-gray-500">
                                {buscando
                                    ? "Buscando movimientos..."
                                    : "Cargando movimientos..."}
                            </p>
                        </div>
                    ) : movimientos.length === 0 ? (
                        <div className="py-12 text-center">
                            <History size={32} className="mx-auto mb-3 text-gray-400" />
                            <p className="font-medium text-gray-600">
                                No hay movimientos registrados
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="sticky top-0 border-b border-gray-200 bg-gray-50">
                                    <tr>
                                        <th className="px-5 py-3  text-left font-medium text-gray-500">
                                            Fecha
                                        </th>
                                        <th className="px-5 py-3  text-left font-medium text-gray-500">
                                            Producto
                                        </th>
                                        <th className="px-5 py-3  text-left font-medium text-gray-500">
                                            Movimiento
                                        </th>
                                        <th className="px-5 py-3  text-left font-medium text-gray-500">
                                            Origen
                                        </th>
                                        <th className="px-5 py-3  text-right font-medium text-gray-500">
                                            Cantidad
                                        </th>
                                        <th className="px-5 py-3  text-right font-medium text-gray-500">
                                            Usuario
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {movimientos.map((movimiento) => {
                                        const esSalida = movimiento.tipo === "salida" ||
                                            (
                                                movimiento.tipo === "ajuste" &&
                                                movimiento.signo_ajuste === -1
                                            );

                                        return (
                                            <tr
                                                key={movimiento.id}
                                                className="transition hover:bg-gray-50"
                                            >
                                                <td className="whitespace-nowrap px-5 py-4 text-gray-500">
                                                    {new Date(
                                                        movimiento.created_at
                                                    ).toLocaleString(
                                                        "es-MX",
                                                        {
                                                            dateStyle: "short",
                                                            timeStyle: "short",
                                                        }
                                                    )}
                                                </td>
                                                <td className="px-5 py-4">
                                                    <p className="font-medium text-gray-900">
                                                        {movimiento.producto?.nombre ?? "Producto eliminado"}
                                                    </p>
                                                    {movimiento.producto?.codigo_barras && (
                                                        <p className="mt-0.5 text-xs text-gray-500">
                                                            {
                                                                movimiento
                                                                    .producto
                                                                    .codigo_barras
                                                            }
                                                        </p>
                                                    )}
                                                    {movimiento.observaciones && (
                                                        <p className="mt-1 text-xs text-gray-500">
                                                            {movimiento.observaciones}
                                                        </p>
                                                    )}

                                                </td>
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-2">
                                                        {esSalida ? (
                                                            <ArrowUpFromLine size={17} className="text-gray-500" />
                                                        ) : (
                                                            <ArrowDownToLine size={17} className="text-gray-500" />
                                                        )}
                                                        <span className="capitalize font-medium text-gray-800">
                                                            {obtenerTextoMovimiento(movimiento)}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-5 py-4 capitalize text-gray-500">
                                                    {obtenerTextoOrigen(movimiento.origen)}
                                                </td>
                                                <td className="whitespace-nowrap px-5 py-4 text-right font-semibold text-gray-900">
                                                    {esSalida ? "-" : "+"}
                                                    {Number(
                                                        movimiento.cantidad
                                                    ).toLocaleString(
                                                        "es-MX",
                                                        {
                                                            maximumFractionDigits: 2,
                                                        }
                                                    )}
                                                    {" "}
                                                    <span className="font-normal text-gray-500">
                                                        {movimiento.producto?.unidad_stock}{movimiento.cantidad !== 1 ? "s" : ""}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-4 text-gray-500 text-right">
                                                    {movimiento.usuario?.nombre ?? "Sistema"}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                            {hayMas && (
                                <div className="flex justify-center border-t border-gray-100 p-4">
                                    <button
                                        type="button"
                                        onClick={cargarMasMovimientos}
                                        disabled={cargandoMas}
                                        className="cursor-pointer rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {cargandoMas
                                            ? "Cargando..."
                                            : "Ver más movimientos"}
                                    </button>
                                </div>
                            )}

                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}