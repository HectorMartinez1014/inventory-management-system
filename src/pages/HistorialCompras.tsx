import { useCallback, useEffect, useState } from "react"
import { Search, X, ArrowLeft, Eye, ArrowRight } from "lucide-react"
import { useNavigate } from "react-router-dom"
import toast from "react-hot-toast"
import { supabase } from "../lib/supabase"
import type { Compra } from "../types"
import ModalDetalleCompra from "../components/modalDetalleCompra"

export default function HistorialCompras() {
    const navigate = useNavigate();
    const [compras, setCompras] = useState<Compra[]>([]);
    const [cargando, setCargando] = useState(false);

    const [busqueda, setBusqueda] = useState("");
    const [fechaDesde, setFechaDesde] = useState("");
    const [fechaHasta, setFechaHasta] = useState("");

    const [modalDetalle, setModalDetalle] = useState(false);
    const [compraSeleccionada, setCompraSeleccionada] = useState<number | null>(null);
    const LIMITE = 50;
    const [pagina, setPagina] = useState(1);
    const [totalRegistros, setTotalRegistros] = useState(0);
    const totalPaginas = Math.ceil(totalRegistros / LIMITE);
    const [busquedaDebounce, setBusquedaDebounce] = useState("");

    const desde = (pagina - 1) * LIMITE;
    const hasta = desde + LIMITE - 1;

    const cargarCompras = useCallback(async () => {
        setCargando(true);

        let query = supabase
            .from("compras")
            .select(`
                id,
                proveedor_id,
                folio,
                observaciones,
                total,
                created_at,
                proveedor:proveedores (
                    nombre
                ),
                detalles:detalle_compra (
                    id,
                    producto_id,
                    cantidad,
                    precio,
                    factor_compra,
                    peso_total,
                    producto:productos (
                        nombre,
                        unidad_compra,
                        requiere_peso
                    )
                )
            `, { count: "exact" });
        if (fechaDesde) {
            query = query.gte("created_at", `${fechaDesde}T00:00:00`);    
        }
        if (fechaHasta) {
            query = query.lte("created_at", `${fechaHasta}T23:59:59`);
        }

        const texto = busquedaDebounce.trim();

        if (texto !== "") {
            const numero = Number(texto);
            if (!isNaN(numero)) {
                query = query.eq("id", numero);
            } else {
                const { data: proveedores, error: errorProveedores } =
                    await supabase
                        .from("proveedores")
                        .select("id")
                        .ilike("nombre", `%${texto}%`);
                if (errorProveedores) {
                    console.error(errorProveedores);
                    toast.error("Error al buscar proveedor");
                    setCargando(false);
                    return;
                }
                const idsProveedores = proveedores?.map((p) => p.id) ?? [];

                if (idsProveedores.length > 0) {
                    query = query.or(
                        `folio.ilike.%${texto}%,proveedor_id.in.(${idsProveedores.join(",")})`
                    );
                } else {
                    query = query.ilike("folio", `%${texto}%`)
                }
            }
        }

        query = query
            .order("created_at", {ascending: false})
            .order("id", { ascending: false })
            .range(desde, hasta);

        const { data, error, count } = await query;

        if (error) {
            console.error("Error al cargar historial de compras:", error);
            toast.error("Error al cargar el historial de compras");
            setCompras([]);
            setTotalRegistros(0);
            setCargando(false);
            return;
        }
        setCompras((data ?? []) as unknown as Compra[]);
        if (count !== null) {
            setTotalRegistros(count);
        }
        setCargando(false);
    }, [fechaDesde, fechaHasta, busquedaDebounce, desde, hasta]);

    useEffect(() => {
        void cargarCompras();
    }, [cargarCompras]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setBusquedaDebounce(busqueda);
        }, 400);
        return () => clearTimeout(timer);
    }, [busqueda])


    const limpiarFiltros = () => {
        setBusqueda("");
        setFechaDesde("");
        setFechaHasta("");
        setPagina(1);
    };

    const formatearFecha = (fecha: string) => {
        return new Date(fecha).toLocaleString("es-MX", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    };

    const formatearPrecio = (valor: number | null) => {
        return `$${Number(valor ?? 0).toLocaleString("es-MX", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;
    };

    const abrirDetalle = (compraId: number) => {
        setCompraSeleccionada(compraId);
        setModalDetalle(true);
    }

    return (
        <div className="min-h-[calc(100vh-48px)] p-4">
            <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-md sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-xl font-bold text-gray-900">Historial de compras</h1>
                        <p className="mt-1 text-sm text-gray-500">
                            Consulta las compras registradas y sus detalles
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => navigate("/compras")}
                        className="flex w-fit  cursor-pointer items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                    >
                        <ArrowLeft size={18} />
                        Nueva compra
                    </button>
                </div>
                <div className="rounded-2xl bg-white p-4 shadow-md">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
                        <div className="flex-1">
                            <label className="mb-1 block text-xs font-medium text-gray-500">
                                Buscar
                            </label>
                            <div className="relative">
                                <Search
                                    size={18}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />
                                <input
                                    type="text"
                                    value={busqueda}
                                    onChange={(e) => {
                                        setBusqueda(e.target.value)
                                        setPagina(1);
                                    }}
                                    placeholder="Proveedor, folio o ID..."
                                    className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                />
                            </div>
                        </div>
                        <div className="w-full lg:w-48">
                            <label className="mb-1 block text-xs font-medium text-gray-500">
                                Desde
                            </label>
                            <input
                                type="date"
                                value={fechaDesde}
                                onChange={(e) => {
                                    setFechaDesde(e.target.value)
                                    setPagina(1)
                                }}
                                className="w-full rounded-xl border border-gray-200 p-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"

                            />
                        </div>
                        <div className="w-full lg:w-48">
                            <label className="mb-1 block text-xs font-medium text-gray-500">
                                Hasta
                            </label>
                            <input
                                type="date"
                                value={fechaHasta}
                                onChange={(e) => {
                                    setFechaHasta(e.target.value)
                                    setPagina(1)
                                }}
                                className="w-full rounded-xl border border-gray-200 p-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                            />
                        </div>
                        {(busqueda || fechaDesde || fechaHasta) && (
                            <button
                                type="button"
                                onClick={limpiarFiltros}
                                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
                            >
                                <X size={17} />
                                Limpiar
                            </button>
                        )}
                    </div>
                </div>
                <div className="flex flex-col rounded-2xl bg-white shadow-md">
                    <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                        <div>
                            <h2 className="font-semibold text-gray-900">
                                Compras registradas
                            </h2>
                            {!cargando && (
                                <p className="mt-0.5 text-xs text-gray-500">
                                    {totalRegistros}{" "}
                                    {totalRegistros === 1
                                        ? "compra"
                                        : "compras"
                                    }
                                </p>
                            )}
                        </div>
                    </div>
                    <div>
                        {cargando ? (
                            <div className="flex h-full items-center justify-center">
                                <p className="text-sm text-gray-500">
                                    Cargando compras...
                                </p>
                            </div>
                        ) : compras.length === 0 ? (
                            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100">
                                    <Search size={22} className="text-gray-400" />
                                </div>
                                <p className="font-medium text-gray-400">
                                    No se encontraron compras
                                </p>
                                <p className="mt-1 text-sm text-gray-400">
                                    {totalRegistros === 0 && !busqueda && !fechaDesde && !fechaHasta
                                        ? "Todavía no hay compras registradas."
                                        : "Prueba modificando los filtros de búsqueda."
                                    }
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="hidden sm:block">
                                    <table className="w-full text-sm">
                                        <thead className="sticky top-0 z-10 border-b border-gray-200 bg-gray-50">
                                            <tr>
                                                <th className="px-5 py-3 text-left font-medium text-gray-500">
                                                    Fecha
                                                </th>
                                                <th className="px-5 py-3 text-left font-medium text-gray-500">
                                                    Proveedor
                                                </th>
                                                <th className="px-5 py-3 text-left font-medium text-gray-500">
                                                    Folio
                                                </th>
                                                <th className="px-5 py-3 text-left font-medium text-gray-500">
                                                    Productos
                                                </th>
                                                <th className="px-5 py-3 text-center font-medium text-gray-500">
                                                    Total
                                                </th>
                                                <th className="px-5 py-3 text-center font-medium text-gray-500">
                                                    Detalle
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {compras.map((compra) => (
                                                <tr
                                                    key={compra.id}
                                                    className="transition hover:bg-gray-50"
                                                >
                                                    <td className="px-5 py-4 text-gray-600">
                                                        {formatearFecha(
                                                            compra.created_at
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-4 font-medium text-gray-900">
                                                        {compra.proveedor?.nombre ?? "Sin proveedor"}
                                                    </td>
                                                    <td className="px-5 py-4 text-gray-600">
                                                        {compra.folio || "—"}
                                                    </td>
                                                    <td className="px-5 PY-4 text-center text-gray-600">
                                                        {compra.detalles.length}
                                                    </td>
                                                    <td className="px-5 py-4 text-center font-semibold text-gray-900">
                                                        {formatearPrecio(compra.total)}
                                                    </td>
                                                    <td className="px-5 py-4 text-center">
                                                        <button
                                                            type="button"
                                                            onClick={() => abrirDetalle(compra.id)}
                                                            className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
                                                        >
                                                            <Eye size={17} />
                                                            Ver
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <div className="space-y-3 p-3 sm:hidden">
                                    {compras.map((compra) => (
                                        <div
                                            key={compra.id}
                                            className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <p className="text-xs font-medium text-gray-400">
                                                        PROVEEDOR
                                                    </p>
                                                    <p className="mt-0.5 truncate text-base font-semibold text-gray-900">
                                                        {compra.proveedor?.nombre ?? "Sin proveedor"}
                                                    </p>
                                                </div>
                                                <div className="shrink-0 rounded-lg bg-gray-100 px-2.5 py-1">
                                                    <span className="text-xs font-medium text-gray-600">
                                                        #{compra.id}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="mt-4 grid grid-cols-2 gap-3">
                                                <div>
                                                    <p className="text-xs font-medium text-gray-400">
                                                        Fecha
                                                    </p>
                                                    <p className="mt-0.5 text-sm text-gray-700">
                                                        {new Date(compra.created_at).toLocaleDateString(
                                                            "es-MX",
                                                            {
                                                                day: "2-digit",
                                                                month: "short",
                                                                year: "numeric",
                                                            }
                                                        )}
                                                    </p>
                                                    <p className="text-xs text-gray-400">
                                                        {new Date(compra.created_at).toLocaleTimeString(
                                                            "es-MX",
                                                            {
                                                                hour: "2-digit",
                                                                minute: "2-digit",
                                                            }
                                                        )}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-xs font-medium text-gray-400">
                                                        Folio
                                                    </p>
                                                    <p className="mt-0.5 truncate text-sm font-medium text-gray-700">
                                                        {compra.folio || "Sin folio"}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-xs font-medium text-gray-400">
                                                        Productos
                                                    </p>
                                                    <p className="mt-0.5 text-sm font-medium text-gray-700">
                                                        {compra.detalles.length}{" "}
                                                        {compra.detalles.length === 1
                                                            ? "producto"
                                                            : "productos"    
                                                        }
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-xs font-medium text-gray-400">
                                                        Total
                                                    </p>
                                                    <p className="mt-0.5 text-base font-bold text-green-700">
                                                        {formatearPrecio(compra.total)}
                                                    </p>
                                                </div>  
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => abrirDetalle(compra.id)}
                                                className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-800 active:scale-[0.98]"
                                            >
                                                <Eye size={17}/>
                                                Ver detalle
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>
                    {totalPaginas > 1 && (
                        <div className="flex flex-col items-center justify-center gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:gap-4">
                            <button
                                type="button"
                                disabled={pagina === 1}
                                onClick={() => setPagina((p) => p-1)}
                                className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                            >
                                <ArrowLeft/> Anterior
                            </button>
                            <span className="text-sm font-semibold text-gray-700">
                                Página {pagina} de {totalPaginas}
                            </span>
                            <button
                                type="button"
                                disabled={pagina === totalPaginas}
                                onClick={() => setPagina((p) => p + 1)}
                                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                            >
                                Siguiente <ArrowRight/>
                            </button>
                        </div>
                    )}
                </div>
            </div>
            <ModalDetalleCompra
                open={modalDetalle}
                compraId={compraSeleccionada}
                onClose={() => {
                    setModalDetalle(false);
                    setCompraSeleccionada(null);
                }}
            />
        </div>
    )
}