
import { useCallback, useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import {
    CalendarDays,
    ChartNoAxesCombined,
    Store,
    Plus,
    Pencil,
    TrendingUp,
    Wallet,
    LoaderCircle,
    X,
    Save,
    FileText,
    RefreshCw,
    Receipt,
    Trash2,
    House,
    Zap,
    Wifi,
    CircleDollarSign,
} from "lucide-react"
import type { FormEvent } from "react"
import toast from "react-hot-toast"
import { supabase } from "../lib/supabase"
import type { FormularioGanancia, GananciaMensual, Sucursal, RegistroSucursal } from "../types"
import { useModalEscape } from "../hooks/useModalEscape"
import { useModalScroll } from "../hooks/useModalScroll"


interface GastoSucursal  {
    id: number;
    sucursal_id: number | null;
    origen: "sucursal" | "tianguis";
    fecha: string;
    concepto: string;
    categoria: string;
    importe: number | string;
    observaciones: string | null;
    usuario_id: string | null;
    created_at: string;
    updated_at: string;
}

type FormularioGasto = {
    fecha: string
    concepto: string
    categoria: string
    importe: string
    observaciones: string
}

const categoriasGasto = [
    "Renta",
    "Electricidad",
    "Agua",
    "Internet",
    "Nómina",
    "Transporte",
    "Mantenimiento",
    "Impuestos",
    "Otros",
]

const obtenerFechaActual = () => {
    const fecha = new Date()
    const anio = fecha.getFullYear()
    const mes = String(fecha.getMonth() + 1).padStart(2, "0")
    const dia = String(fecha.getDate()).padStart(2, "0")
    return `${anio}-${mes}-${dia}`
}


const obtenerMesActual = () => {
    const fecha = new Date();
    return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}`;
};

const formatearMoneda = (cantidad: number) =>
    new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: "MXN",
    }).format(cantidad);

const formatearNumero = (cantidad: number) =>
    new Intl.NumberFormat("es-MX", {
        maximumFractionDigits: 2,
    }).format(cantidad);

const obtenerNombreMes = (mes: number) =>
    new Date(2000, mes - 1, 1).toLocaleDateString("es-MX", {
        month: "long",
    });

export default function GananciasMensuales() {

    const navigate = useNavigate();

    const [mesSeleccionado, setMesSeleccionado] = useState(obtenerMesActual);

    const [sucursales, setSucursales] = useState<Sucursal[]>([]);
    const [registros, setRegistros] = useState<GananciaMensual[]>([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [errorCarga, setErrorCarga] = useState(false);
    const [sucursalSeleccionada, setSucursalSeleccionada] = useState<Sucursal | null>(null);
    const [registroEditando, setRegistroEditando] = useState<GananciaMensual | null>(null);
    const [formulario, setFormulario] = useState<FormularioGanancia>({ ventas_totales: "", ganancia: "", observaciones: "", });
    const [anio, mes] = mesSeleccionado.split("-").map(Number);

    const [gastos, setGastos] = useState<GastoSucursal[]>([])
    const [sucursalGasto, setSucursalGasto] = useState<Sucursal | null>(null)
    const [gastoEditando, setGastoEditando] = useState<GastoSucursal | null>(null)
    const [guardandoGasto, setGuardandoGasto] = useState(false)
    const [gastoEliminando, setGastoEliminando] = useState<GastoSucursal | null>(null)
    const [eliminandoGasto, setEliminandoGasto] = useState(false)
    const registroTianguis = registros.find((registro) => registro.origen === "tianguis");
    const [esTianguis, setEsTianguis] = useState(false);

    const [formularioGasto, setFormularioGasto] = useState<FormularioGasto>({
        fecha: obtenerFechaActual(),
        concepto: "",
        categoria: "Otros",
        importe: "",
        observaciones: "",
    })


    const cargarDatos = useCallback(async () => {
        setCargando(true);
        setErrorCarga(false);
        if (
            !Number.isInteger(anio) ||
            !Number.isInteger(mes) ||
            anio < 2000 ||
            anio > 2100 ||
            mes < 1 ||
            mes > 12
        ) {
            setCargando(false);
            setErrorCarga(true);
            return;
        }
        try {
            const { data: sucursalesData, error: errorSucursales } =
                await supabase
                    .from("sucursales")
                    .select("id, nombre")
                    .neq("id", 1)
                    .eq("activo", 1)
                    .order("nombre");
            if (errorSucursales) {
                throw errorSucursales;
            }
            const { data: registrosData, error: errorRegistros } =
                await supabase
                    .from("ganancias_mensuales")
                    .select("*")
                    .eq("anio", anio)
                    .eq("mes", mes);
            if (errorRegistros) {
                throw errorRegistros;
            }

            const inicioMes = `${anio}-${String(mes).padStart(2, "0")}-01`
            const fechaSiguiente = new Date(anio, mes, 1)
            const inicioMesSiguiente =
                `${fechaSiguiente.getFullYear()}-${String(fechaSiguiente.getMonth() + 1).padStart(2, "0")}-01`

            const { data: gastosData, error: errorGastos } = await supabase
                .from("gastos_sucursal")
                .select("*")
                .gte("fecha", inicioMes)
                .lt("fecha", inicioMesSiguiente)
                .order("fecha", { ascending: false })

            if (errorGastos) {
                throw errorGastos
            }

            setGastos((gastosData ?? []) as GastoSucursal[])

            setSucursales(sucursalesData ?? []);
            setRegistros(registrosData ?? []);
        } catch (error) {
            console.error("Error al cargar ganancias mensuales:", error);
            setErrorCarga(true);
            toast.error("No se pudieron cargar los datos del mes.");
        } finally {
            setCargando(false);
        }
    }, [anio, mes]);

    useEffect(() => {
        const verificarSesion = async () => {
            const { data, error } = await supabase.auth.getUser();
            if (error || !data.user) {
                navigate("/login");
                return;
            }
            await cargarDatos();
        };
        verificarSesion();
    }, [navigate, cargarDatos]);

    const registrosPorSucursal: RegistroSucursal[] = sucursales.map(
        (sucursal) => ({
            sucursal,
            registro:
                registros.find(
                    (registro) => registro.sucursal_id === sucursal.id
                ) ?? null,
        })
    );

    const totalVentas = registros.reduce(
        (total, registro) =>
            total + Number(registro.ventas_totales),
        0
    );

    const totalGanancia = registros.reduce(
        (total, registro) => total + Number(registro.ganancia),
        0
    );

    const porcentajeTotal =
        totalVentas > 0 ? (totalGanancia / totalVentas) * 100 : null;

    const totalGastos = gastos.reduce(
        (total, gasto) => total + Number(gasto.importe),
        0
    )

    const gananciaRestante = totalGanancia - totalGastos

    const formatearFecha = (fecha: string) =>
        new Date(`${fecha}T12:00:00`).toLocaleDateString("es-MX", {
            day: "numeric",
            month: "short",
            year: "numeric",
        })

    const abrirNuevo = (sucursal: Sucursal) => {
        setEsTianguis(false);
        setSucursalSeleccionada(sucursal);
        setRegistroEditando(null);

        setFormulario({
            ventas_totales: "",
            ganancia: "",
            observaciones: "",
        });
    };

    const abrirNuevoTianguis = () => {
        setEsTianguis(true);
        setSucursalSeleccionada(null);
        setRegistroEditando(null);

        setFormulario({
            ventas_totales: "",
            ganancia: "",
            observaciones: "",
        });
    };

    const abrirEdicion = (sucursal: Sucursal, registro: GananciaMensual) => {
        setEsTianguis(false);
        setSucursalSeleccionada(sucursal);
        setRegistroEditando(registro);
        setFormulario({
            ventas_totales: String(registro.ventas_totales),
            ganancia: String(registro.ganancia),
            observaciones: registro.observaciones ?? "",
        });
    };

    const abrirEdicionTianguis = (registro: GananciaMensual) => {
        setEsTianguis(true);
        setSucursalSeleccionada(null);
        setRegistroEditando(registro);
        setFormulario({
            ventas_totales: String(registro.ventas_totales),
            ganancia: String(registro.ganancia),
            observaciones: registro.observaciones ?? "",
        })
    }

    const cerrarFormulario = () => {
        if (guardando) return;

        setSucursalSeleccionada(null);
        setRegistroEditando(null);
        setEsTianguis(false);
    };

    const guardarRegistro = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!esTianguis && !sucursalSeleccionada) return;

        const ventas = Number(formulario.ventas_totales);
        const ganancia = Number(formulario.ganancia);

        if (
            formulario.ventas_totales.trim() === "" ||
            formulario.ganancia.trim() === "" ||
            !Number.isFinite(ventas) ||
            !Number.isFinite(ganancia) ||
            ventas < 0 ||
            ganancia < 0
        ) {
            toast.error("Ingresa cantidades válidas mayores o iguales a 0");
            return;
        }
        if (
            !Number.isSafeInteger(anio) ||
            !Number.isSafeInteger(mes) ||
            anio < 2000 ||
            anio > 2100 ||
            mes < 1 ||
            mes > 12
        ) {
            toast.error("Selecciona un mes y un año válido");
            return;
        }
        setGuardando(true);
        try {
            if (registroEditando) {
                const { error } = await supabase
                    .from("ganancias_mensuales")
                    .update({
                        ventas_totales: ventas,
                        ganancia,
                        observaciones: formulario.observaciones.trim() || null,
                        origen: esTianguis ? "tianguis" : "sucursal",
                        updated_at: new Date().toISOString(),
                    })
                    .eq("id", registroEditando.id);
                if (error) throw error;
                toast.success("Registro actualizado correctamente");
            } else {
                const { data: usuarioData, error: errorUsuario } =
                    await supabase.auth.getUser();
                if (errorUsuario) throw errorUsuario;
                if (!usuarioData.user) {
                    toast.error("Tu sesión ha expirado. Inicia sesión nuevamente.");
                    navigate("/login");
                    return;
                }
                const { error } = await supabase
                    .from("ganancias_mensuales")
                    .insert({
                        sucursal_id: esTianguis ? null : sucursalSeleccionada?.id,
                        origen: esTianguis ? "tianguis" : "sucursal",
                        anio,
                        mes,
                        ventas_totales: ventas,
                        ganancia,
                        observaciones: formulario.observaciones.trim() || null,
                        usuario_id: usuarioData.user.id,
                    });
                if (error) {
                    if (error.code === "23505") {
                        toast.error("Ya existe un registro para está sucursal y este mes. Actualiza el registro existente.");
                        await cargarDatos();
                        return;
                    }
                    throw error;
                }
                toast.success("Registro guardado correctamente.");
            }
            setSucursalSeleccionada(null);
            setRegistroEditando(null);
            await cargarDatos();
        } catch (error) {
            console.error("Error al guardar la ganancia mensual:", error);
            toast.error("No se pudo guardar el registro.");
        } finally {
            setGuardando(false);
        }
    };

    const abrirNuevoGasto = (sucursal: Sucursal) => {
        setSucursalGasto(sucursal)
        setGastoEditando(null)
        setFormularioGasto({
            fecha: obtenerFechaActual().startsWith(mesSeleccionado)
                ? obtenerFechaActual()
                : `${mesSeleccionado}-01`,
            concepto: "",
            categoria: "Otros",
            importe: "",
            observaciones: "",
        })
    }

    const abrirEdicionGasto = (gasto: GastoSucursal) => {
        const sucursal = sucursales.find(
            (item) => item.id === gasto.sucursal_id
        )

        if (!sucursal) {
            toast.error("No se encontró la sucursal de este gasto.")
            return
        }

        setSucursalGasto(sucursal)
        setGastoEditando(gasto)
        setFormularioGasto({
            fecha: gasto.fecha,
            concepto: gasto.concepto,
            categoria: gasto.categoria,
            importe: String(gasto.importe),
            observaciones: gasto.observaciones ?? "",
        })
    }

    const cerrarFormularioGasto = () => {
        if (guardandoGasto) return
        setSucursalGasto(null)
        setGastoEditando(null)
    }

    const guardarGasto = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (!sucursalGasto) return

        const importe = Number(formularioGasto.importe)

        if (
            !formularioGasto.concepto.trim() ||
            !formularioGasto.fecha ||
            !Number.isFinite(importe) ||
            importe <= 0 ||
            !/^\d{4}-\d{2}-\d{2}$/.test(formularioGasto.fecha)
        ) {
            toast.error("Revisa el concepto, la fecha y el importe.")
            return
        }

        if (!formularioGasto.fecha.startsWith(mesSeleccionado)) {
            toast.error("La fecha del gasto debe pertenecer al mes seleccionado.")
            return
        }

        setGuardandoGasto(true)

        try {
            const { data: usuarioData, error: errorUsuario } =
                await supabase.auth.getUser()

            if (errorUsuario) throw errorUsuario

            if (!usuarioData.user) {
                toast.error("Tu sesión ha expirado. Inicia sesión nuevamente.")
                navigate("/login")
                return
            }

            const datosGasto = {
                sucursal_id: sucursalGasto.id,
                fecha: formularioGasto.fecha,
                concepto: formularioGasto.concepto.trim(),
                categoria: formularioGasto.categoria,
                importe,
                observaciones: formularioGasto.observaciones.trim() || null,
                updated_at: new Date().toISOString(),
            }

            if (gastoEditando) {
                const { error } = await supabase
                    .from("gastos_sucursal")
                    .update(datosGasto)
                    .eq("id", gastoEditando.id)

                if (error) throw error
                toast.success("Gasto actualizado correctamente.")
            } else {
                const { error } = await supabase
                    .from("gastos_sucursal")
                    .insert({
                        ...datosGasto,
                        usuario_id: usuarioData.user.id,
                    })

                if (error) throw error
                toast.success("Gasto registrado correctamente.")
            }

            setSucursalGasto(null)
            setGastoEditando(null)
            await cargarDatos()
        } catch (error) {
            console.error("Error al guardar el gasto:", error)
            toast.error("No se pudo guardar el gasto.")
        } finally {
            setGuardandoGasto(false)
        }
    }

    const eliminarGasto = async () => {
        if (!gastoEliminando || eliminandoGasto) return

        setEliminandoGasto(true)

        try {
            const { error } = await supabase
                .from("gastos_sucursal")
                .delete()
                .eq("id", gastoEliminando.id)

            if (error) throw error

            toast.success("Gasto eliminado correctamente.")
            setGastoEliminando(null)
            await cargarDatos()
        } catch (error) {
            console.error("Error al eliminar el gasto:", error)
            toast.error("No se pudo eliminar el gasto.")
        } finally {
            setEliminandoGasto(false)
        }
    }

    const cerrarModalActivo = () => {
        if (gastoEliminando) {
            if (!eliminandoGasto) {
                setGastoEliminando(null);
            }
            return;
        }

        if (sucursalGasto) {
            cerrarFormularioGasto();
            return;
        }

        if (sucursalSeleccionada || esTianguis) {
            cerrarFormulario();
        }
    };

    const hayModalAbierto =
        Boolean(gastoEliminando) ||
        Boolean(sucursalGasto) ||
        Boolean(sucursalSeleccionada) ||
        esTianguis;

    const hayOperacionEnCurso =
        eliminandoGasto ||
        guardandoGasto ||
        guardando;

    useModalEscape(
        hayModalAbierto,
        cerrarModalActivo,
        hayOperacionEnCurso
    );

    useModalScroll(hayModalAbierto);

    return (
        <div className="min-h-full bg-gray-50/60 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-400">
                <div className="mb-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                                <ChartNoAxesCombined size={22} />
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                                    Ganancias mensuales
                                </h1>
                                <p className="mt-0.5 text-sm text-gray-500">
                                    Ventas y ganancias por sucursal.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 shadow-sm">
                            <CalendarDays size={19} className="shrink-0 text-gray-400" />
                            <input
                                type="month"
                                value={mesSeleccionado}
                                onChange={(e) => setMesSeleccionado(e.target.value)}
                                className="min-w-0 bg-transparent text-sm font-semibold text-gray-700 outline-none"
                                aria-label="Seleccionar mes"
                            />
                        </div>
                    </div>
                </div>
                <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-500">
                                Ventas totales
                            </p>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                <Wallet size={20} />
                            </div>
                        </div>
                        <p className="mt-3 text-2xl font-bold tracking-tight text-gray-900">
                            {formatearMoneda(totalVentas)}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            {registros.length}{" "}
                            {registros.length === 1
                                ? "sucursal registrada"
                                : "sucursales registradas"}
                        </p>
                    </div>
                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-500">
                                Ganancia total
                            </p>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                <TrendingUp size={20} />
                            </div>
                        </div>
                        <p className="mt-3 text-2xl font-bold tracking-tight text-gray-900">
                            {formatearMoneda(totalGanancia)}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            Suma de las ganancias registradas
                        </p>
                    </div>
                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:col-span-2 xl:col-span-1">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-500">
                                Ganancia sobre ventas
                            </p>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                                <ChartNoAxesCombined size={20} />
                            </div>
                        </div>
                        <p className="mt-3 text-2xl font-bold tracking-tight text-gray-900">
                            {porcentajeTotal === null
                                ? "-"
                                : `${formatearNumero(porcentajeTotal)}%`}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            {porcentajeTotal === null
                                ? "Registra ventas para calcular el porcentaje"
                                : "Ganancia total ÷ ventas totales"}
                        </p>
                    </div>
                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-500">Gastos del mes</p>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                                <Receipt size={20} />
                            </div>
                        </div>
                        <p className="mt-3 text-2xl font-bold tracking-tight text-gray-900">
                            {formatearMoneda(totalGastos)}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            {gastos.length} {gastos.length === 1 ? "gasto registrado" : "gastos registrados"}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-500">
                                Ganancia después de gastos
                            </p>
                            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${gananciaRestante >= 0
                                    ? "bg-emerald-50 text-emerald-600"
                                    : "bg-red-50 text-red-600"
                                }`}>
                                <CircleDollarSign size={20} />
                            </div>
                        </div>
                        <p className={`mt-3 text-2xl font-bold tracking-tight ${gananciaRestante >= 0 ? "text-emerald-700" : "text-red-700"
                            }`}>
                            {formatearMoneda(gananciaRestante)}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                            Ganancia registrada menos gastos
                        </p>
                    </div>

                </div>

                <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">

                    <div>
                        <h2 className="text-lg font-bold text-gray-900">
                            Registro mensual
                        </h2>
                        <p className="mt-0.5 text-sm text-gray-500">
                            {obtenerNombreMes(mes)} de {anio}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => void cargarDatos()}
                        disabled={cargando}
                        className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-600 shadow-sm transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto cursor-pointer"
                    >
                        <RefreshCw size={16} className={cargando ? "animate-spin" : ""} />
                        Actualizar
                    </button>
                </div>
                
                <div className="mb-4 overflow-hidden rounded-2xl border border-emerald-200 bg-white">
                    <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                <Store size={21}/>
                            </div>
                            <div>
                                <h3 className="font-bold text-gray-900">
                                    Tianguis
                                </h3>
                                <p className="mt-0.5 text-sm text-gray-500">
                                    {registroTianguis
                                        ? "Registro guardado para este mes"
                                        : "Sin registro para este mes"
                                    }
                                </p>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 sm:min-w-64">
                            <div className="rounded-xl bg-gray-50 p-3">
                                <p className="text-xs font-medium text-gray-500">
                                    Ventas
                                </p>
                                <p className="mt-1 text-sm font-bold text-gray-900">
                                    {formatearMoneda(
                                        Number(registroTianguis?.ventas_totales ?? 0)
                                    )}
                                </p>
                            </div>
                            <div className="rounded-xl bg-gray-50 p-3">
                                <p className="text-xs font-medium text-gray-500">
                                    Ganancia
                                </p>
                                <p className="mt-1 text-sm font-bold text-emerald-700">
                                    {formatearMoneda(
                                        Number(registroTianguis?.ganancia ?? 0)
                                    )}
                                </p>
                            </div>
                        </div>
                        {registroTianguis ? (
                            <button
                                type="button"
                                onClick={() => abrirEdicionTianguis(registroTianguis)}
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 cursor-pointer"
                            >
                                <Pencil size={16}/>
                                Editar
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={abrirNuevoTianguis}
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700 cursor-pointer"
                            >
                                <Plus size={16}/>
                                Registrar Tianguis
                            </button>
                        )}
                    </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white text-sm">
                    {cargando ? (
                        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                            <LoaderCircle size={30} className="animate-spin text-blue-600" />
                            <p className="mt-3 text-sm font-medium text-gray-600">
                                Cargando información...
                            </p>
                        </div>
                    ) : errorCarga ? (
                        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-500">
                                <FileText size={25} />
                            </div>
                            <h3 className="mt-4 font-semibold text-gray-800">
                                No se pudo cargar la información
                            </h3>
                            <p className="mt-1 text-sm text-gray-500">
                                Verifica tu conexión e inténtalo nuevamente.
                            </p>
                            <button
                                type="button"
                                onClick={() => void cargarDatos()}
                                className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 cursor-pointer"
                            >
                                Intentar de nuevo
                            </button>
                        </div>
                    ) : sucursales.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                            <Store size={30} className="text-gray-400" />
                            <h3 className="mt-3 font-semibold text-gray-800">
                                No hay sucursales
                            </h3>
                            <p className="mt-1 text-sm text-gray-500">
                                Registra una sucursal para comenzar.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="divide-y divide-gray-100 md:hidden">
                                {registrosPorSucursal.map(
                                    ({ sucursal, registro }) => {
                                        const ventas = Number(registro?.ventas_totales ?? 0);
                                        const ganancia = Number(registro?.ganancia ?? 0);
                                        const porcentaje = ventas > 0 ? (ganancia / ventas) * 100 : null;

                                        return (
                                            <div className="p-4" key={sucursal.id}>
                                                <div className="flex items-start gap-3">
                                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                                        <Store size={21} />
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <h3 className="font-bold text-gray-900">
                                                            {sucursal.nombre}
                                                        </h3>
                                                        <p className="mt-0.5 text-xs text-gray-500">
                                                            {registro
                                                                ? "Registro guardado"
                                                                : "Sin registro para este mes"}
                                                        </p>
                                                    </div>
                                                    {registro && (
                                                        <button
                                                            type="button"
                                                            onClick={() => abrirEdicion(sucursal, registro)}
                                                            className="cursor-pointer inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
                                                        >
                                                            <Pencil size={14} />
                                                            Editar
                                                        </button>
                                                    )}
                                                </div>
                                                <div className="mt-4 grid grid-cols-2 gap-3">
                                                    <div className="rounded-xl bg-gray-50 p-3">
                                                        <p className="text-xs font-medium text-gray-500">
                                                            Ventas
                                                        </p>
                                                        <p className="mt-1 wrap-break-word text-sm font-bold text-gray-900">
                                                            {formatearMoneda(ventas)}
                                                        </p>
                                                    </div>
                                                    <div className="rounded-xl bg-gray-50 p-3">
                                                        <p className="text-xs font-medium text-gray-500">
                                                            Ganancia
                                                        </p>
                                                        <p className="mt-1 wrap-break-word text-sm font-bold text-emerald-700">
                                                            {formatearMoneda(ganancia)}
                                                        </p>
                                                    </div>
                                                    <div className="col-span-2 flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2.5">
                                                        <span className="text-xs font-medium text-gray-500">
                                                            Ganancias sobre ventas
                                                        </span>
                                                        <span className="text-sm font-bold text-gray-800">
                                                            {porcentaje === null
                                                                ? "—"
                                                                : `${formatearNumero(porcentaje)}%`}
                                                        </span>
                                                    </div>
                                                </div>
                                                {!registro && (
                                                    <button
                                                        type="button"
                                                        onClick={() => abrirNuevo(sucursal)}
                                                        className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                                                    >
                                                        <Plus size={17} />
                                                        Registrar mes
                                                    </button>
                                                )}
                                            </div>
                                        )
                                    }
                                )}
                            </div>
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full">
                                    <thead className="border-b border-gray-200 bg-gray-50">
                                        <tr>
                                            <th className="px-5 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-gray-500">
                                                Sucursal
                                            </th>
                                            <th className="px-5 py-3.5 text-right text-xs font-bold uppercase tracking-wider text-gray-500">
                                                Ventas totales
                                            </th>
                                            <th className="px-5 py-3.5 text-right text-xs font-bold uppercase tracking-wider text-gray-500">
                                                Ganancia
                                            </th>
                                            <th className="px-5 py-3.5 text-right text-xs font-bold uppercase tracking-wider text-gray-500">
                                                % sobre ventas
                                            </th>
                                            <th className="px-5 py-3.5 text-right text-xs font-bold uppercase tracking-wider text-gray-500">
                                                Acción
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {registrosPorSucursal.map(
                                            ({ sucursal, registro }) => {
                                                const ventas = Number(registro?.ventas_totales ?? 0);
                                                const ganancia = Number(registro?.ganancia ?? 0);
                                                const porcentaje = ventas > 0 ? (ganancia / ventas) * 100 : null;

                                                return (
                                                    <tr key={sucursal.id} className="transition hover:bg-blue-50/30">
                                                        <td className="px-5 py-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                                                    <Store size={17} />
                                                                </div>
                                                                <div>
                                                                    <p className="text-sm font-semibold text-gray-800">
                                                                        {sucursal.nombre}
                                                                    </p>
                                                                    <p className="mt-0.5 text-xs text-gray-400">
                                                                        {registro ? "Registrado" : "Pendiente"}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-5 py-4 text-right">
                                                            <span className="text-sm font-semibold text-gray-700">
                                                                {formatearMoneda(ventas)}
                                                            </span>
                                                        </td>
                                                        <td className="px-5 py-4 text-right">
                                                            <span className="text-sm font-semibold text-emerald-700">
                                                                {formatearMoneda(ganancia)}
                                                            </span>
                                                        </td>
                                                        <td className="px-5 py-4 text-right">
                                                            <span className="text-sm font-semibold text-gray-700">
                                                                {porcentaje ===
                                                                    null
                                                                    ? "—"
                                                                    : `${formatearNumero(porcentaje)}%`}
                                                            </span>
                                                        </td>
                                                        <td className="px-5 py-4 text-right">
                                                            {registro ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => abrirEdicion(sucursal, registro)}
                                                                    className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                                                                >
                                                                    <Pencil size={14} />
                                                                    Editar
                                                                </button>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => abrirNuevo(sucursal)}
                                                                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 cursor-pointer"
                                                                >
                                                                    <Plus size={14} />
                                                                    Registrar
                                                                </button>
                                                            )}
                                                        </td>
                                                    </tr>
                                                )
                                            }
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>
                

                <div className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white">
                    <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                                <Receipt size={20} />
                            </div>
                            <div>
                                <h2 className="font-bold text-gray-900">Gastos del mes</h2>
                                <p className="text-sm text-gray-500">
                                    Pagos de {obtenerNombreMes(mes)} de {anio}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {sucursales.map((sucursal) => (
                                <button
                                    key={sucursal.id}
                                    type="button"
                                    onClick={() => abrirNuevoGasto(sucursal)}
                                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 text-sm font-semibold text-white transition hover:bg-blue-700 cursor-pointer"
                                >
                                    <Plus size={16} />
                                    <span className="hidden sm:inline">Agregar gasto · </span>
                                    {sucursal.nombre}
                                </button>
                            ))}
                        </div>
                    </div>

                    {gastos.length === 0 ? (
                        <div className="flex flex-col items-center px-5 py-10 text-center">
                            <Receipt size={30} className="text-gray-300" />
                            <h3 className="mt-3 font-semibold text-gray-800">
                                Sin gastos registrados
                            </h3>
                            <p className="mt-1 max-w-sm text-sm text-gray-500">
                                Agrega la renta, electricidad y otros pagos para conocer la
                                ganancia después de gastos.
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="divide-y divide-gray-100 md:hidden">
                                {gastos.map((gasto) => {
                                    const sucursal = sucursales.find(
                                        (item) => item.id === gasto.sucursal_id
                                    )

                                    return (
                                        <div key={gasto.id} className="p-4">
                                            <div className="flex items-start gap-3">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-gray-500">
                                                    {gasto.categoria === "Renta" ? (
                                                        <House size={19} />
                                                    ) : gasto.categoria === "Electricidad" ? (
                                                        <Zap size={19} />
                                                    ) : gasto.categoria === "Internet" ? (
                                                        <Wifi size={19} />
                                                    ) : (
                                                        <Receipt size={19} />
                                                    )}
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <p className="font-semibold text-gray-900">
                                                        {gasto.concepto}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-gray-500">
                                                        {sucursal?.nombre ?? "Sucursal"} · {formatearFecha(gasto.fecha)}
                                                    </p>
                                                    <span className="mt-2 inline-flex rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                                                        {gasto.categoria}
                                                    </span>
                                                </div>

                                                <p className="shrink-0 text-sm font-bold text-gray-900">
                                                    {formatearMoneda(Number(gasto.importe))}
                                                </p>
                                            </div>

                                            {gasto.observaciones && (
                                                <p className="mt-3 text-sm text-gray-500">
                                                    {gasto.observaciones}
                                                </p>
                                            )}

                                            <div className="mt-3 flex justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => abrirEdicionGasto(gasto)}
                                                    className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                                                >
                                                    <Pencil size={14} /> Editar
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setGastoEliminando(gasto)}
                                                    className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                                                >
                                                    <Trash2 size={14} /> Eliminar
                                                </button>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>

                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full">
                                    <thead className="border-b border-gray-200 bg-gray-50">
                                        <tr>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">Fecha</th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">Concepto</th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">Sucursal</th>
                                            <th className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500">Categoría</th>
                                            <th className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-gray-500">Importe</th>
                                            <th className="px-5 py-3 text-right text-xs font-bold uppercase tracking-wider text-gray-500">Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {gastos.map((gasto) => {
                                            const sucursal = sucursales.find(
                                                (item) => item.id === gasto.sucursal_id
                                            )

                                            return (
                                                <tr key={gasto.id} className="hover:bg-gray-50/70">
                                                    <td className="whitespace-nowrap px-5 py-4 text-sm text-gray-600">
                                                        {formatearFecha(gasto.fecha)}
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <p className="font-semibold text-gray-800">{gasto.concepto}</p>
                                                        {gasto.observaciones && (
                                                            <p className="mt-1 max-w-xs truncate text-xs text-gray-500">
                                                                {gasto.observaciones}
                                                            </p>
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-4 text-sm text-gray-600">
                                                        {sucursal?.nombre ?? "—"}
                                                    </td>
                                                    <td className="px-5 py-4 text-sm text-gray-600">
                                                        {gasto.categoria}
                                                    </td>
                                                    <td className="px-5 py-4 text-right font-semibold text-gray-800">
                                                        {formatearMoneda(Number(gasto.importe))}
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <div className="flex justify-end gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => abrirEdicionGasto(gasto)}
                                                                aria-label="Editar gasto"
                                                                className="cursor-pointer rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-blue-50 hover:text-blue-700"
                                                            >
                                                                <Pencil size={15} />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setGastoEliminando(gasto)}
                                                                aria-label="Eliminar gasto"
                                                                className="cursor-pointer rounded-lg border border-red-100 p-2 text-red-600 hover:bg-red-50"
                                                            >
                                                                <Trash2 size={15} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50/70 px-4 py-3 sm:px-5">
                                <span className="text-sm font-medium text-gray-500">
                                    Total de gastos
                                </span>
                                <span className="text-lg font-bold text-gray-900">
                                    {formatearMoneda(totalGastos)}
                                </span>
                            </div>
                        </>
                    )}
                </div>

                
            </div>
            {(sucursalSeleccionada || esTianguis) && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="titulo-formulario-ganancia"
                        className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl"
                    >
                        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4 sm:px-6">
                            <div>
                                <div className="flex items-center gap-2">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                        {registroEditando ? (
                                            <Pencil size={18} />
                                        ) : (
                                            <Plus size={19} />
                                        )}
                                    </div>
                                    <h2 className="text-lg font-bold text-gray-900" id="titulo-formulario-ganancia">
                                        {registroEditando
                                            ? "Editar registro"
                                            : "Registrar ganancias"}
                                    </h2>
                                </div>
                                <p className="mt-2 text-sm text-gray-500">
                                    {esTianguis ? "Tianguis" : sucursalSeleccionada?.nombre} ·{" "}
                                    {obtenerNombreMes(mes)} de {anio}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={cerrarFormulario}
                                disabled={guardando}
                                aria-label="Cerrar formulario"
                                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 cursor-pointer"
                            >
                                <X size={19} />
                            </button>
                        </div>
                        <form onSubmit={guardarRegistro}>
                            <div className="space-y-5 px-5 py-5 sm:px-6">
                                <div>
                                    <label htmlFor="ventas-totales" className="mb-1.5 block text-sm font-semibold text-gray-700">Ventas totales</label>
                                    <div className="relative">
                                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">
                                            $
                                        </span>
                                        <input
                                            type="number"
                                            id="ventas-totales"
                                            min="0"
                                            step="0.01"
                                            inputMode="decimal"
                                            required
                                            autoFocus
                                            value={formulario.ventas_totales}
                                            onChange={(e) =>
                                                setFormulario((actual) => ({
                                                    ...actual,
                                                    ventas_totales: e.target.value,
                                                }))
                                            }
                                            placeholder="0.00"
                                            className="h-12 w-full rounded-xl border border-gray-200 bg-white pl-8 pr-4 text-sm font-semibold text-gray-800 outline-none transition placeholder:text-gray-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="gananacia-mensual" className="mb-1.5 block text-sm font-semibold text-gray-700">Ganancia del mes</label>
                                    <div className="relative">
                                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">$</span>
                                        <input
                                            type="number"
                                            id="ganancia-mensual"
                                            min="0"
                                            step="0.01"
                                            inputMode="decimal"
                                            required
                                            value={formulario.ganancia}
                                            onChange={(e) =>
                                                setFormulario((actual) => ({
                                                    ...actual,
                                                    ganancia: e.target.value
                                                }))
                                            }
                                            placeholder="0.00"
                                            className="h-12 w-full rounded-xl border border-gray-200 bg-white pl-8 pr-4 text-sm font-semibold text-gray-800 outline-none transition placeholder:text-gray-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"

                                        />
                                    </div>
                                </div>
                                <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <p className="text-sm font-semibold text-blue-900">
                                                Ganancia sobre ventas
                                            </p>
                                            <p className="mt-0.5 text-xs text-blue-700">
                                                Cálculo automático
                                            </p>
                                        </div>
                                        <p className="text-xl font-bold text-blue-800">
                                            {formulario.ventas_totales.trim() !==
                                                "" &&
                                                formulario.ganancia.trim() !==
                                                "" &&
                                                Number(
                                                    formulario.ventas_totales
                                                ) > 0 &&
                                                Number.isFinite(
                                                    Number(formulario.ventas_totales)
                                                ) &&
                                                Number.isFinite(
                                                    Number(formulario.ganancia)
                                                ) &&
                                                Number(formulario.ganancia) >= 0
                                                ? `${formatearNumero(
                                                    (Number(
                                                        formulario.ganancia
                                                    ) /
                                                        Number(formulario.ventas_totales)) * 100
                                                )}%` : "—"}
                                        </p>
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="observaciones-ganancia" className="mb-1.5 block text-sm font-semibold text-gray-700">
                                        Observaciones{" "}
                                        <span className="font-normal text-gray-400">
                                            (opcional)
                                        </span>
                                    </label>
                                    <textarea
                                        id="observaciones-ganancia"
                                        rows={3}
                                        maxLength={1000}
                                        value={formulario.observaciones}
                                        onChange={(e) =>
                                            setFormulario((actual) => ({
                                                ...actual,
                                                observaciones: e.target.value,
                                            }))
                                        }
                                        placeholder="Notas o aclaraciones del mes..."
                                        className="w-full resize-y rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                                    />
                                </div>
                            </div>
                            <div className="flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50/70 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                                <button
                                    type="button"
                                    onClick={cerrarFormulario}
                                    disabled={guardando}
                                    className="h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={guardando}
                                    className="inline-flex h-11 items-center cursor-pointer justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {guardando ? (
                                        <LoaderCircle size={17} className="animate-spin" />
                                    ) : (
                                        <Save size={17} />
                                    )}
                                    {guardando
                                        ? "Guardando..."
                                        : registroEditando
                                            ? "Guardar cambios"
                                            : "Guardar registro"
                                    }
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {sucursalGasto && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="titulo-formulario-gasto"
                        className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl"
                    >
                        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-4 sm:px-6">
                            <div>
                                <div className="flex items-center gap-2">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                                        {gastoEditando ? <Pencil size={18} /> : <Receipt size={19} />}
                                    </div>
                                    <h2 id="titulo-formulario-gasto" className="text-lg font-bold text-gray-900">
                                        {gastoEditando ? "Editar gasto" : "Registrar gasto"}
                                    </h2>
                                </div>
                                <p className="mt-2 text-sm text-gray-500">
                                    {sucursalGasto.nombre} · {obtenerNombreMes(mes)} de {anio}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={cerrarFormularioGasto}
                                disabled={guardandoGasto}
                                aria-label="Cerrar formulario"
                                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 disabled:opacity-50 cursor-pointer"
                            >
                                <X size={19} />
                            </button>
                        </div>

                        <form onSubmit={guardarGasto}>
                            <div className="space-y-4 px-5 py-5 sm:px-6">
                                <div>
                                    <label htmlFor="gasto-concepto" className="mb-1.5 block text-sm font-semibold text-gray-700">
                                        Concepto
                                    </label>
                                    <input
                                        id="gasto-concepto"
                                        required
                                        maxLength={150}
                                        autoFocus
                                        value={formularioGasto.concepto}
                                        onChange={(e) => setFormularioGasto((actual) => ({
                                            ...actual,
                                            concepto: e.target.value,
                                        }))}
                                        placeholder="Ej. Renta del local"
                                        className="h-12 w-full rounded-xl border border-gray-200 px-3.5 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                                    />
                                </div>

                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="gasto-categoria" className="mb-1.5 block text-sm font-semibold text-gray-700">
                                            Categoría
                                        </label>
                                        <select
                                            id="gasto-categoria"
                                            value={formularioGasto.categoria}
                                            onChange={(e) => setFormularioGasto((actual) => ({
                                                ...actual,
                                                categoria: e.target.value,
                                            }))}
                                            className="h-12 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-blue-500"
                                        >
                                            {categoriasGasto.map((categoria) => (
                                                <option key={categoria} value={categoria}>
                                                    {categoria}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label htmlFor="gasto-fecha" className="mb-1.5 block text-sm font-semibold text-gray-700">
                                            Fecha del pago
                                        </label>
                                        <input
                                            id="gasto-fecha"
                                            type="date"
                                            required
                                            min={`${mesSeleccionado}-01`}
                                            max={`${mesSeleccionado}-${new Date(anio, mes, 0).getDate()}`}
                                            value={formularioGasto.fecha}
                                            onChange={(e) => setFormularioGasto((actual) => ({
                                                ...actual,
                                                fecha: e.target.value,
                                            }))}
                                            className="h-12 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-blue-500"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="gasto-importe" className="mb-1.5 block text-sm font-semibold text-gray-700">
                                        Importe
                                    </label>
                                    <div className="relative">
                                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">$</span>
                                        <input
                                            id="gasto-importe"
                                            type="number"
                                            min="0.01"
                                            step="0.01"
                                            inputMode="decimal"
                                            required
                                            value={formularioGasto.importe}
                                            onChange={(e) => setFormularioGasto((actual) => ({
                                                ...actual,
                                                importe: e.target.value,
                                            }))}
                                            placeholder="0.00"
                                            className="h-12 w-full rounded-xl border border-gray-200 bg-white pl-8 pr-4 text-sm font-semibold text-gray-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="gasto-observaciones" className="mb-1.5 block text-sm font-semibold text-gray-700">
                                        Observaciones <span className="font-normal text-gray-400">(opcional)</span>
                                    </label>
                                    <textarea
                                        id="gasto-observaciones"
                                        rows={3}
                                        maxLength={1000}
                                        value={formularioGasto.observaciones}
                                        onChange={(e) => setFormularioGasto((actual) => ({
                                            ...actual,
                                            observaciones: e.target.value,
                                        }))}
                                        placeholder="Notas del pago..."
                                        className="w-full resize-y rounded-xl border border-gray-200 px-3.5 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50/70 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                                <button
                                    type="button"
                                    onClick={cerrarFormularioGasto}
                                    disabled={guardandoGasto}
                                    className="cursor-pointer h-11 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={guardandoGasto}
                                    className="cursor-pointer inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                                >
                                    {guardandoGasto
                                        ? <LoaderCircle size={17} className="animate-spin" />
                                        : <Save size={17} />}
                                    {guardandoGasto
                                        ? "Guardando..."
                                        : gastoEditando ? "Guardar cambios" : "Guardar gasto"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {gastoEliminando && (
                <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4">
                    <div
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="titulo-eliminar-gasto"
                        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
                    >
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
                            <Trash2 size={22} />
                        </div>
                        <h2 id="titulo-eliminar-gasto" className="mt-4 text-lg font-bold text-gray-900">
                            ¿Eliminar este gasto?
                        </h2>
                        <p className="mt-2 text-sm text-gray-500">
                            Se eliminará <strong>{gastoEliminando.concepto}</strong> por{" "}
                            <strong>{formatearMoneda(Number(gastoEliminando.importe))}</strong>.
                            Esta acción no se puede deshacer.
                        </p>
                        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                disabled={eliminandoGasto}
                                onClick={() => setGastoEliminando(null)}
                                className="cursor-pointer h-11 rounded-xl border border-gray-200 px-4 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                disabled={eliminandoGasto}
                                onClick={() => void eliminarGasto()}
                                className="cursor-pointer inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                            >
                                {eliminandoGasto && <LoaderCircle size={16} className="animate-spin" />}
                                {eliminandoGasto ? "Eliminando..." : "Sí, eliminar"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}