import { useEffect, useState, useRef, useCallback } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import type { ProductoSurtido } from "../types/productoSurtido";
import type { ProductoPresentacion, Sucursal } from "../types";
import toast from "react-hot-toast";
import { X, ListCheck, ArrowLeft, Check, SquareSlash, CircleX, TriangleAlert, Search, ListChecks } from "lucide-react";
import { useNavigate } from "react-router-dom";
import TarjetaProductoSurtido from "../components/tarjetaProductoSurtido";
import ModalSeleccionPresentacion from "../components/modalSeleccionPresentacion";
import { useAuth } from "../context/useAuth";

export default function Surtido() {
    const { esAdmin } = useAuth();
    const {id} = useParams();
    const [productos, setProductos] = useState<ProductoSurtido[]>([]);
    const [loading, setLoading] = useState(false);
    const [busqueda, setBusqueda] = useState("");
    const [modalFinalizar, setModalFinalizar] = useState(false);
    const [confirmando, setConfirmando] = useState(false);
    const [sucursal, setSucursal] = useState<Sucursal | null>(null);
    const navigate = useNavigate();
    const inputBusqueda = useRef<HTMLInputElement>(null);
    const productosRef = useRef<ProductoSurtido[]>([]);
    const timeoutRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
    const productoRef = useRef<Map<number, HTMLDivElement>>(new Map());
    const footerRefs = useRef<HTMLDivElement>(null);
    const [userId, setUserId] = useState<string | null>(null);
    const [productosEnEspera, setProductosEnEspera] = useState<Set<number>>(new Set());
    const [productosSaliendo, setProductosSaliendo] = useState<Set<number>>(new Set());

    const timersEspera = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
    const timersSalida = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());
    const [autoProcesando, setAutoProcesando] = useState(false);
    const [autoSurtidoAplicado, setAutoSurtidoAplicado] = useState(false);

    const respaldoAutoSurtido = useRef<Map<number, number> | null>(null);

    const [modalSeleccionProducto, setModalSeleccionProducto] = useState<ProductoSurtido | null>(null);
    const [presentaciones, setPresentaciones] = useState<ProductoPresentacion[]>([]);
    const [filtro, setFiltro] = useState<"todos" | "por_surtir" | "pendientes" | "parciales" | "completos">("todos");


    const completos = productos.filter(
        p => p.cantidad_surtida >= p.solicitado
    ).length;

    const parciales = productos.filter(
        p =>
            p.cantidad_surtida > 0 &&
            p.cantidad_surtida < p.solicitado
    ).length;

    const pendientes = productos.filter(
        p => p.cantidad_surtida === 0
    ).length;

    const obtenerProductos = useCallback(async (mostrarCarga = false) => {
        if (!id) return;

        if (mostrarCarga) {
            setLoading(true);
        }

        try {
            const { data, error } = await supabase
                .from("vista_surtido")
                .select("*")
                .eq("lista_id", id)
                .order("nombre");

            if (error) {
                console.error("Error al cargar productos:", error);
                return;
            }

            const productosNuevos = (data || []).map((p) => ({
                ...p,
                cantidad_surtida:
                    p.cantidad_surtida ??
                    Math.max(0, Math.min(p.solicitado, p.disponible)),
            })) as ProductoSurtido[];

            setProductos((anteriores) => {
                // Primera carga: respetamos el orden recibido de Supabase.
                if (anteriores.length === 0) {
                    return productosNuevos;
                }

                const idsActuales = new Set(
                    anteriores.map((producto) => producto.id)
                );

                const productosActualizados = new Map(
                    productosNuevos.map((producto) => [
                        producto.id,
                        producto,
                    ])
                );

                // Conservamos la posición de los productos existentes.
                const conservados = anteriores
                    .filter((producto) => productosActualizados.has(producto.id))
                    .map((producto) => productosActualizados.get(producto.id)!);

                // Los productos nuevos se agregan al final.
                const agregados = productosNuevos.filter(
                    (producto) => !idsActuales.has(producto.id)
                );

                return [...conservados, ...agregados];
            });
        } finally {
            if (mostrarCarga) {
                setLoading(false);
            }
        }
    }, [id]);
    
    const obtenerSucursal = async () => {
        if (!id) return;
        const { error, data } = await supabase
            .from("listas")
            .select(`
                sucursal:sucursal_id(
                    id,
                    nombre
                )
            `)
            .eq("id", id)
            .single();

        if (!error && data) {
            const sucursalData = data.sucursal as unknown as Sucursal;
            setSucursal(sucursalData);
        }
    };

    const confirmarLista = async () => {
        try {
            setConfirmando(true);
            await esperarDebounce();

            const { data: userData } = await supabase.auth.getUser();

            if (!userData.user) {
                throw new Error("Usuario no autenticado");
            }

            const { error } = await supabase.rpc(
                "confirmar_lista",
                {
                    p_lista_id: Number(id),
                    p_usuario_id: userData.user.id
                }
            );
            if (error) throw error;
            toast.success("Lista surtida correctamente");
            navigate("/listas");

        } catch (error) {
            console.error(error);
            if (error instanceof Error) {
                toast.error(error.message);
            } else {
                toast.error("No fue posible finalizar")
            }
        } finally {
            setConfirmando(false);
        }
    }

    const cumpleFiltro = (
        producto: ProductoSurtido,
        cantidad: number
    ) => {
        switch (filtro) {
            case "por_surtir":
                return cantidad < producto.solicitado;

            case "pendientes":
                return cantidad === 0;

            case "parciales":
                return cantidad > 0 && cantidad < producto.solicitado;

            case "completos":
                return cantidad >= producto.solicitado;

            default:
                return true;
        }
    };

    const mantenerSiSaleDelFiltro = (
        producto: ProductoSurtido,
        nuevaCantidad: number
    ) => {
        const cumpleAntes = cumpleFiltro(
            producto,
            producto.cantidad_surtida
        );

        const cumpleDespues = cumpleFiltro(
            producto,
            nuevaCantidad
        );

        if (cumpleAntes && !cumpleDespues) {
            mantenerProductoVisible(producto.id);
        }
    };

    const mantenerProductoVisible = (productoId: number) => {
        const timerAnterior = timersEspera.current.get(productoId);
        const timerSalidaAnterior = timersSalida.current.get(productoId);

        if (timerAnterior) clearTimeout(timerAnterior);
        if (timerSalidaAnterior) clearTimeout(timerSalidaAnterior);

        timersSalida.current.delete(productoId);

        setProductosEnEspera(prev => new Set(prev).add(productoId));

        setProductosSaliendo(prev => {
            const nuevo = new Set(prev);
            nuevo.delete(productoId);
            return nuevo;
        });

        const timer = setTimeout(() => {
            setProductosSaliendo(prev => new Set(prev).add(productoId));

            const timerSalida = setTimeout(() => {
                setProductosEnEspera(prev => {
                    const nuevo = new Set(prev);
                    nuevo.delete(productoId);
                    return nuevo;
                });

                setProductosSaliendo(prev => {
                    const nuevo = new Set(prev);
                    nuevo.delete(productoId);
                    return nuevo;
                });

                timersEspera.current.delete(productoId);
                timersSalida.current.delete(productoId);
            }, 300);

            timersSalida.current.set(productoId, timerSalida);
        }, 10000);

        timersEspera.current.set(productoId, timer);
    };

    const limpiarProductosEnEspera = () => {
        timersEspera.current.forEach(clearTimeout);
        timersSalida.current.forEach(clearTimeout);

        timersEspera.current.clear();
        timersSalida.current.clear();

        setProductosEnEspera(new Set());
        setProductosSaliendo(new Set());
    };

    const cambiarFiltro = (nuevoFiltro: typeof filtro) => {
        limpiarProductosEnEspera();
        setFiltro(nuevoFiltro);
    };

    useEffect(() => {
        const timersEsperaActual = timersEspera.current;
        const timersSalidaActual = timersSalida.current;

        return () => {
            timersEsperaActual.forEach(clearTimeout);
            timersSalidaActual.forEach(clearTimeout);
        };
    }, []);

    const productosFiltrados = productos.filter((producto) => {
        const coincideBusqueda = producto.nombre
            .toLowerCase()
            .includes(busqueda.toLowerCase());

        const surtida = producto.cantidad_surtida ?? 0;
        const solicitado = producto.solicitado;

        const esPendiente = surtida === 0;
        const esParcial = surtida > 0 && surtida < solicitado;
        const esCompleto = surtida >= solicitado;

        let coincideFiltro = true;

        switch (filtro) {
            case "por_surtir":
                coincideFiltro = surtida < solicitado;
                break;
            case "pendientes":
                coincideFiltro = esPendiente;
                break;
            case "parciales":
                coincideFiltro = esParcial;
                break;
            case "completos":
                coincideFiltro = esCompleto;
                break;
        }

        return coincideBusqueda && (coincideFiltro || productosEnEspera.has(producto.id));
    });

    useEffect(() => {
        void obtenerProductos(true);
        void obtenerSucursal();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    useEffect(() => {
        inputBusqueda.current?.focus();
    }, []);

    useEffect(() => {
        productosRef.current = productos;
    }, [productos])

    useEffect(() => {
        if (modalFinalizar) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }

        return () => {
            document.body.style.overflow = "";
        };
    }, [modalFinalizar]);

    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (
                e.key === "Escape" &&
                modalFinalizar &&
                !confirmando
            ) {
                setModalFinalizar(false);
            }
        };

        window.addEventListener("keydown", handleEscape);

        return () =>
            window.removeEventListener("keydown", handleEscape);
    }, [modalFinalizar, confirmando]);

    useEffect(() => {
        const cargarUsuario = async () => {
            const { data } = await supabase.auth.getUser();
            setUserId(data.user?.id ?? null);
        };
        void cargarUsuario();
    }, [])

    useEffect(() => {
        if (!id) return;
       
        const chanel = supabase
            .channel(`lista-${id}`)
            
            .on(
                "postgres_changes",
                {
                    event: "UPDATE",
                    schema: "public",
                    table: "detalle_lista",
                    filter: `lista_id=eq.${id}`,
                },
                (payload) => {
                    const detalle = payload.new as {
                        id: number;
                        cantidad: number;
                        cantidad_surtida: number;
                    };

                    const old = payload.old as {
                        cantidad: number;
                        cantidad_surtida: number;
                    }

                    if (detalle.cantidad !== old.cantidad) {
                        void obtenerProductos();
                        return;
                    }

                    if (timeoutRef.current.has(detalle.id)) {
                        return;
                    }
                    setProductos((prev) =>
                        prev.map((p) =>
                            p.id === detalle.id
                                ? {
                                    ...p,
                                    cantidad_surtida: detalle.cantidad_surtida,
                                }
                            : p
                        )
                    );
                }
            )
            .on(
                "postgres_changes",
                {
                    event: "INSERT",
                    schema: "public",
                    table: "detalle_lista",
                    filter: `lista_id=eq.${id}`,
                },
                async () => {
                    await obtenerProductos();
                }
            )

            .on(
                "postgres_changes",
                {
                    event: "DELETE",
                    schema: "public",
                    table: "detalle_lista",
                    filter: `lista_id=eq.${id}`,
                },
                async () => {
                    await obtenerProductos();
                }
            )

            .on(
                "postgres_changes",
                {
                    event: "UPDATE",
                    schema: "public",
                    table: "listas",
                    filter: `id=eq.${id}`
                },
                (payload) => {
                    const lista = payload.new as {
                        estado: string;
                    };

                    if (lista.estado === "surtida") {
                        toast.success("La lista fue finalizada por otro usuario.");
                        navigate("/listas")
                    };
                    
                }
            )

            .subscribe();
        return () => {
            void supabase.removeChannel(chanel);
        };
    }, [id, navigate, obtenerProductos]);    

    
    const autoSurtir = async () => {
        if (autoProcesando || !userId) {
            if (!userId) toast.error("No se pudo identificar al usuario");
            return;
        }

        setAutoProcesando(true);

        try {
            timeoutRef.current.forEach(clearTimeout);
            timeoutRef.current.clear();

            const respaldo = new Map<number, number>();

            const productosActualizados = productos.map((p) => {
                const nuevaCantidad = Math.max(
                    0,
                    Math.min(p.solicitado, p.disponible)
                );

                if (nuevaCantidad !== p.cantidad_surtida) {
                    respaldo.set(p.id, p.cantidad_surtida);
                    mantenerSiSaleDelFiltro(p, nuevaCantidad);
                }

                return {
                    ...p,
                    cantidad_surtida: nuevaCantidad
                };
            });
            

            if (respaldo.size === 0) {
                respaldoAutoSurtido.current = null;
                setAutoSurtidoAplicado(false);
                toast.success("Las cantidades ya están actualizadas");
                return;
            }

            setProductos(productosActualizados);

            const resultados = await Promise.all(
                productosActualizados
                    .filter(p => respaldo.has(p.id))
                    .map(p =>
                        guardarCantidad(p.id, p.cantidad_surtida, false)
                    )
            );

            if (resultados.some(resultado => !resultado)) {
                respaldoAutoSurtido.current = null;
                setAutoSurtidoAplicado(false);

                await obtenerProductos();

                toast.error("No se pudieron guardar todos los cambios");
                return;
            }

            respaldoAutoSurtido.current = respaldo;
            setAutoSurtidoAplicado(true);

            toast.success("Surtido automático guardado");

        } catch (error) {
            console.error(error);
            respaldoAutoSurtido.current = null;
            setAutoSurtidoAplicado(false);

            await obtenerProductos();

            toast.error("Ocurrió un error al realizar el surtido");
        } finally {
            setAutoProcesando(false);
        }
    };

    const revertirAutoSurtido = async () => {
        const respaldo = respaldoAutoSurtido.current;

        if (!respaldo || autoProcesando) return;

        setAutoProcesando(true);

        try {
            respaldo.forEach((cantidadAnterior, productoId) => {
                const producto = productos.find(
                    p => p.id === productoId
                );

                if (producto) {
                    mantenerSiSaleDelFiltro(producto, cantidadAnterior);
                }
            });
            const productosActualizados = productos.map(p => ({
                ...p,
                cantidad_surtida: respaldo.has(p.id)
                    ? respaldo.get(p.id)!
                    : p.cantidad_surtida
            }));

            setProductos(productosActualizados);

            const resultados = await Promise.all(
                [...respaldo.entries()].map(([productoId, cantidad]) =>
                    guardarCantidad(productoId, cantidad, false)
                )
            );

            if (resultados.some(resultado => !resultado)) {
                await obtenerProductos();

                respaldoAutoSurtido.current = null;
                setAutoSurtidoAplicado(false);

                toast.error("No se pudieron restaurar todas las cantidades");
                return;
            }

            respaldoAutoSurtido.current = null;
            setAutoSurtidoAplicado(false);

            toast.success("Se restauraron las cantidades anteriores");

        } catch (error) {
            console.error(error);

            await obtenerProductos();

            respaldoAutoSurtido.current = null;
            setAutoSurtidoAplicado(false);

            toast.error("No se pudo revertir el surtido");
        } finally {
            setAutoProcesando(false);
        }
    };

    const guardarCantidad = async (
        detalleId: number,
        cantidad: number,
        mostrarError = true
    ): Promise<boolean> => {
        if (!userId) return false;

        const { error } = await supabase
            .from("detalle_lista")
            .update({
                cantidad_surtida: cantidad,
                surtido_por: userId,
                surtido_en: new Date().toISOString()
            })
            .eq("id", detalleId);

        if (error) {
            console.error(error);

            if (mostrarError) {
                toast.error("No se pudo guardar el cambio");
            }

            return false;
        }
        if (cantidad < 0) {
            if (mostrarError) {
                toast.error("La cantidad surtida no puede ser negativa");
            }
            return false;
        }

        return true;
    };

    const abrirSelectorProducto = async (producto: ProductoSurtido) => {
        if(!producto.producto_base_id) return;
        const { data, error } = await supabase
            .from("vista_presentaciones")
            .select("*")
            .eq("producto_base_id", producto.producto_base_id)
            .neq("id", producto.producto_id)
            .order("nombre");
        if (error) {
            toast.error("No se pueden cargar las presentaciones");
            return;
        }
        setPresentaciones(data as ProductoPresentacion[]);
        setModalSeleccionProducto(producto)
    }

    const cambiarProducto = async (nuevoProducto: ProductoPresentacion) => {
        if (!modalSeleccionProducto) return;
        const { error } = await supabase
            .from("detalle_lista")
            .update({
                producto_id: nuevoProducto.id,

            })
            .eq("id", modalSeleccionProducto.id);
        if (error) {
            toast.error("No se pudo cambiar la presentación");
            return;
        }
        toast.success("Presentación cambiada");
        setModalSeleccionProducto(null);
        await obtenerProductos();
    }
    

    const actualizarCantidad = async (detalleId: number, cantidad: number) => {
        if (respaldoAutoSurtido.current !== null) {
            respaldoAutoSurtido.current = null;
            setAutoSurtidoAplicado(false);
        }
        const productoActual = productos.find(
            p => p.id === detalleId
        );

        if (productoActual) {
            mantenerSiSaleDelFiltro(productoActual, cantidad);
        }
        setProductos(prev =>
            prev.map(producto => 
                producto.id === detalleId
                    ? {
                        ...producto,
                        cantidad_surtida: cantidad
                    }
                    : producto
            )
        );
        const timeoutAnterior =
            timeoutRef.current.get(detalleId);

        if (timeoutAnterior) {
            clearTimeout(timeoutAnterior);
        }

        const nuevoTimeOut = setTimeout(() => {
            void guardarCantidad(
                detalleId,
                cantidad
            );
            timeoutRef.current.delete(detalleId);
        }, 500);

        timeoutRef.current.set(
            detalleId,
            nuevoTimeOut
        );
    }

    const esperarDebounce = async () => {
        const timers = [...timeoutRef.current.values()];
        if (timers.length === 0) return;
        await new Promise((resolve) => setTimeout(resolve, 600));
    }

    const hayPendientes = productos.some(
        p => p.cantidad_surtida === 0
    );

    const normales = productosFiltrados.filter(
        p => !p.agregado_despues
    );

    const agregados = productosFiltrados.filter(
        p => p.agregado_despues
    )

    const atendidos = completos + parciales;

    const porcentajeAtendido = productos.length > 0
        ? Math.round((atendidos / productos.length) * 100)
        : 0;

        
    return (
        <div className="min-h-screen bg-slate-50 px-3 py-3 sm:px-5 sm:py-5 lg:px-7">
            <div className="mx-auto max-w-400 space-y-4 sm:space-y-5">

                {/* ENCABEZADO */}
                <header className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:rounded-3xl sm:p-5">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                            <button
                                type="button"
                                onClick={() => navigate("/listas")}
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer sm:h-12 sm:w-12 sm:rounded-2xl"
                                aria-label="Volver a listas"
                            >
                                <ArrowLeft size={21} />
                            </button>

                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 sm:h-12 sm:w-12 sm:rounded-2xl">
                                <ListCheck size={26} />
                            </div>

                            <div className="min-w-0">
                                <span className="block truncate text-xs font-semibold text-blue-700 sm:text-sm">
                                    {sucursal?.nombre ?? "Cargando sucursal"}
                                </span>
                                <h1 className="truncate text-lg font-bold text-slate-800 sm:text-2xl">
                                    Surtido de productos
                                </h1>
                            </div>
                        </div>

                        <button
                            type="button"
                            disabled={confirmando || autoProcesando || productos.length === 0}
                            onClick={autoSurtidoAplicado ? revertirAutoSurtido : autoSurtir}
                            className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer sm:rounded-2xl sm:px-5 sm:py-3 sm:text-sm ${
                                autoSurtidoAplicado
                                    ? "bg-amber-500 hover:bg-amber-600"
                                    : "bg-blue-600 hover:bg-blue-700"
                            }`}
                        >
                            {autoProcesando ? (
                                <span className="animate-spin">⏳</span>
                            ) : autoSurtidoAplicado ? (
                                <X size={17} />
                            ) : (
                                <Check size={17} />
                            )}

                            <span className="hidden sm:inline">
                                {autoProcesando
                                    ? "Procesando..."
                                    : autoSurtidoAplicado
                                        ? "Revertir"
                                        : "Auto surtir"}
                            </span>

                            <span className="sm:hidden">
                                {autoProcesando
                                    ? "..."
                                    : autoSurtidoAplicado
                                        ? "Revertir"
                                        : "Auto"}
                            </span>
                        </button>
                    </div>
                </header>

                <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:rounded-3xl sm:p-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                        <div>
                            <h2 className="text-sm font-semibold text-slate-700 sm:text-base">
                                Avance del surtido
                            </h2>
                            <p className="text-xs text-slate-500">
                                {atendidos} de {productos.length} productos atendidos
                            </p>
                        </div>

                        <span className="text-lg font-bold text-blue-700 sm:text-2xl">
                            {porcentajeAtendido}%
                        </span>
                    </div>

                    <div className="mb-4 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                            className="h-full rounded-full bg-blue-600 transition-all duration-300"
                            style={{ width: `${porcentajeAtendido}%` }}
                        />
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:gap-3">
                        <div className="rounded-xl bg-green-50 px-2 py-2.5 text-center sm:rounded-2xl sm:p-3">
                            <div className="mb-1 flex items-center justify-center gap-1 text-green-700">
                                <Check size={16} />
                                <span className="text-[10px] font-medium sm:text-xs">Completos</span>
                            </div>
                            <p className="text-xl font-bold text-green-700 sm:text-2xl">
                                {completos}
                            </p>
                        </div>

                        <div className="rounded-xl bg-amber-50 px-2 py-2.5 text-center sm:rounded-2xl sm:p-3">
                            <div className="mb-1 flex items-center justify-center gap-1 text-amber-700">
                                <SquareSlash size={16} />
                                <span className="text-[10px] font-medium sm:text-xs">Parciales</span>
                            </div>
                            <p className="text-xl font-bold text-amber-700 sm:text-2xl">
                                {parciales}
                            </p>
                        </div>

                        <div className="rounded-xl bg-red-50 px-2 py-2.5 text-center sm:rounded-2xl sm:p-3">
                            <div className="mb-1 flex items-center justify-center gap-1 text-red-700">
                                <CircleX size={16} />
                                <span className="text-[10px] font-medium sm:text-xs">Pendientes</span>
                            </div>
                            <p className="text-xl font-bold text-red-700 sm:text-2xl">
                                {pendientes}
                            </p>
                        </div>
                    </div>
                </section>

                <div className="sticky top-0 z-20">
                    <div className="relative">
                    <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                        ref={inputBusqueda}
                        type="text"
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        placeholder="Buscar producto..."
                        className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-11 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                    />

                    {busqueda.length > 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                setBusqueda("");
                                inputBusqueda.current?.focus();
                            }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                            aria-label="Limpiar búsqueda"
                            title="Limpiar búsqueda"
                        >
                            <X size={18} />
                        </button>
                    )}
                </div>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-2">
                    {[
                        { id: "todos", label: "Todos", cantidad: productos.length },
                        {
                            id: "por_surtir",
                            label: "Por surtir",
                            cantidad: pendientes + parciales,
                        },
                        { id: "pendientes", label: "Pendientes", cantidad: pendientes },
                        { id: "parciales", label: "Parciales", cantidad: parciales },
                        { id: "completos", label: "Completos", cantidad: completos },
                    ].map((opcion) => (
                        <button
                            key={opcion.id}
                            type="button"
                            onClick={() => cambiarFiltro(opcion.id as typeof filtro)}
                            className={`shrink-0 rounded-xl border px-3 py-2 text-sm font-medium transition cursor-pointer ${
                                filtro === opcion.id
                                    ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                            }`}
                        >
                            {opcion.label}
                            <span
                                className={`ml-2 rounded-lg px-1.5 py-0.5 text-xs ${
                                    filtro === opcion.id
                                        ? "bg-white/20 text-white"
                                        : "bg-slate-100 text-slate-600"
                                }`}
                            >
                                {opcion.cantidad}
                            </span>
                        </button>
                    ))}
                </div>

                {loading ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
                        Cargando productos...
                    </div>
                ) : productosFiltrados.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white px-4 py-12 text-center shadow-sm">
                        <Search className="mx-auto mb-3 text-slate-300" size={34} />
                        <p className="font-semibold text-slate-700">
                            {productos.length === 0
                                ? "Esta lista no tiene productos"
                                : busqueda
                                    ? "No se encontraron productos"
                                    : "No hay productos en este filtro"}
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                            {busqueda
                                ? "Intenta buscar con otro nombre."
                                : "Los productos aparecerán aquí cuando estén disponibles."}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                        {normales.map((producto) => (
                            <div
                                key={producto.id}
                                ref={(el) => {
                                    if (el) productoRef.current.set(producto.id, el);
                                    else productoRef.current.delete(producto.id);
                                }}
                                className={`min-w-0 overflow-hidden transition-all duration-300 ease-in-out ${
                                    productosSaliendo.has(producto.id)
                                        ? "max-h-0 translate-y-2 scale-[0.98] opacity-0"
                                        : "max-h-250 translate-y-0 scale-100 opacity-100"
                                }`}
                            >
                                <TarjetaProductoSurtido
                                    producto={producto}
                                    confirmando={confirmando || autoProcesando}
                                    actualizarCantidad={actualizarCantidad}
                                    onCambiarProducto={abrirSelectorProducto}
                                />
                            </div>
                        ))}

                        {agregados.length > 0 && (
                            <>
                                <div className="xl:col-span-2 flex items-center gap-3 pt-3">
                                    <div className="h-px flex-1 bg-orange-200" />
                                    <span className="rounded-full bg-orange-100 px-3 py-1.5 text-center text-xs font-semibold text-orange-700 sm:text-sm">
                                        Agregados o modificados ({agregados.length})
                                    </span>
                                    <div className="h-px flex-1 bg-orange-200" />
                                </div>

                                {agregados.map((producto) => (
                                    <div
                                        key={producto.id}
                                        ref={(el) => {
                                            if (el) productoRef.current.set(producto.id, el);
                                            else productoRef.current.delete(producto.id);
                                        }}
                                        className={`min-w-0 overflow-hidden transition-all duration-300 ease-in-out ${
                                            productosSaliendo.has(producto.id)
                                                ? "max-h-0 translate-y-2 scale-[0.98] opacity-0"
                                                : "max-h-250 translate-y-0 scale-100 opacity-100"
                                        }`}
                                    >
                                        <TarjetaProductoSurtido
                                            producto={producto}
                                            confirmando={confirmando || autoProcesando}
                                            actualizarCantidad={actualizarCantidad}
                                            onCambiarProducto={abrirSelectorProducto}
                                        />
                                    </div>
                                ))}
                            </>
                        )}
                    </div>
                )}
                {esAdmin && (
                    <footer
                        ref={footerRefs}
                        className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:rounded-3xl sm:p-5"
                    >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h2 className="font-bold text-slate-800 sm:text-lg">
                                    Finalizar surtido
                                </h2>
                                <p className="text-xs text-slate-500 sm:text-sm">
                                    Revisa las cantidades antes de confirmar.
                                </p>
                            </div>

                            <div className="flex items-center justify-between gap-3 sm:justify-end">
                                <span className="text-xs text-slate-500 sm:text-sm">
                                    {productos.length} productos · {pendientes} pendientes
                                </span>

                                <button
                                    type="button"
                                    disabled={confirmando || (completos === 0 && parciales === 0)}
                                    onClick={() => setModalFinalizar(true)}
                                    className="cursor-pointer rounded-xl bg-green-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:min-w-52 sm:rounded-2xl sm:px-6 sm:py-3.5"
                                >
                                    Finalizar surtido
                                </button>
                            </div>
                        </div>
                    </footer>
                )}
            </div>

            {/* BOTÓN FLOTANTE */}
            <button
                type="button"
                aria-label={hayPendientes ? "Ir al último producto surtido" : "Ir a finalizar surtido"}
                title={hayPendientes ? "Ir al último producto surtido" : "Ir a finalizar surtido"}
                className="fixed bottom-4 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg transition hover:bg-blue-700 cursor-pointer sm:bottom-6 sm:right-6 sm:h-14 sm:w-14"
                onClick={() => {
                    if (!hayPendientes) {
                        footerRefs.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "center"
                        });
                        return;
                    }

                    const ultimoTrabajado = [...productosFiltrados]
                        .filter((p) => p.cantidad_surtida > 0)
                        .at(-1);

                    if (ultimoTrabajado) {
                        productoRef.current
                            .get(ultimoTrabajado.id)
                            ?.scrollIntoView({
                                behavior: "smooth",
                                block: "center"
                            });
                    }
                }}
            >
                <ListChecks size={24} />
            </button>

            {modalFinalizar && esAdmin && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-6"
                    onClick={() => {
                        if (!confirmando) setModalFinalizar(false);
                    }}
                >
                    <div
                        className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-xl sm:p-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            disabled={confirmando}
                            onClick={() => setModalFinalizar(false)}
                            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                            aria-label="Cerrar"
                        >
                            <X size={20} />
                        </button>

                        <div className="mb-4 flex flex-col items-center text-center">
                            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100">
                                <ListCheck className="text-amber-600" size={30} />
                            </div>
                            <h2 className="mt-3 text-xl font-bold text-slate-800 sm:text-2xl">
                                Finalizar surtido
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                Esta acción descontará el inventario.
                            </p>
                        </div>

                        <div className="my-4 space-y-2 border-y border-slate-100 py-3">
                            <div className="flex justify-between text-sm">
                                <span className="flex items-center gap-2 text-green-700">
                                    <Check size={18} /> Completos
                                </span>
                                <span className="font-bold text-green-700">{completos}</span>
                            </div>

                            <div className="flex justify-between text-sm">
                                <span className="flex items-center gap-2 text-amber-700">
                                    <SquareSlash size={18} /> Parciales
                                </span>
                                <span className="font-bold text-amber-700">{parciales}</span>
                            </div>

                            <div className="flex justify-between text-sm">
                                <span className="flex items-center gap-2 text-red-700">
                                    <CircleX size={18} /> Sin surtir
                                </span>
                                <span className="font-bold text-red-700">{pendientes}</span>
                            </div>
                        </div>

                        <div className="my-4 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                            <p className="mb-1 font-bold">Al confirmar:</p>
                            <ul className="list-inside list-disc space-y-1">
                                <li>Se descontará el inventario.</li>
                                <li>La lista quedará como surtida.</li>
                                <li>Esta acción no puede deshacerse.</li>
                            </ul>
                        </div>

                        {hayPendientes && (
                            <div className="my-4 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                                <p className="flex items-center gap-2 font-bold">
                                    <TriangleAlert size={18} />
                                    Hay {pendientes} productos sin surtir.
                                </p>
                                <p className="mt-1">
                                    ¿Deseas finalizar de todas formas?
                                </p>
                            </div>
                        )}

                        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row">
                            <button
                                type="button"
                                disabled={confirmando}
                                onClick={() => setModalFinalizar(false)}
                                className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                            >
                                Cancelar
                            </button>

                            <button
                                type="button"
                                onClick={confirmarLista}
                                disabled={confirmando}
                                className="flex-1 rounded-xl bg-green-600 px-4 py-3 text-sm font-bold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                            >
                                {confirmando ? "Finalizando..." : "Confirmar"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <ModalSeleccionPresentacion
                abierto={!!modalSeleccionProducto}
                productoActual={modalSeleccionProducto}
                opciones={presentaciones}
                onClose={() => setModalSeleccionProducto(null)}
                onSeleccionar={cambiarProducto}
            />
        </div>
    );

}