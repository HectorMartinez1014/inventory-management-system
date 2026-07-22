import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import type { ProductoSurtido } from "../types/productoSurtido";
import type { Sucursal } from "../types";
import toast from "react-hot-toast";
import { X, ListCheck, Plus, Minus, ArrowLeft, Check, SquareSlash, CircleX, TriangleAlert, Search, ListChecks } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Surtido() {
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
    const footerRef = useRef<HTMLDivElement>(null);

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

    const obtenerProductos = async () => {
        if (!id) return;
        setLoading(true);
        const { data, error } = await supabase
            .from("vista_surtido")
            .select("*")
            .eq("lista_id", id)
            .order("nombre");
        if (error) {
            console.error(error);
        } else {
            setProductos(
                (data || []).map((p) => ({
                    ...p,
                    cantidad_surtida:
                        p.cantidad_surtida ??
                        Math.min(p.solicitado, p.disponible),
                }))
            );
        }
        setLoading(false);
    };
    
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

    const productosFiltrados = productos.filter((p) =>
        p.nombre.toLowerCase().includes(busqueda.toLowerCase())
    )

    useEffect(() => {
        void obtenerProductos();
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
                        cantidad_surtida: number;
                    };

                    if (
                        productosRef.current.some(
                            p => 
                                p.id === detalle.id &&
                                p.cantidad_surtida === detalle.cantidad_surtida 
                        )
                    ) {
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
    }, [id]);    

    const autoSurtir = () => {
        setProductos((prev) => 
            prev.map((p) => ({
                ...p,
                cantidad_surtida: Math.min(
                    p.solicitado,
                    p.disponible
                ),
            }))
        );
    };

    const guardarCantidad = async (detalleId: number, cantidad: number) => {
        console.log("actualizacion")
        const { error } = await supabase
            .from("detalle_lista")
            .update({
                cantidad_surtida: cantidad
            })
            .eq("id", detalleId);
        if (error) {
            console.error(error);
            toast.error("No se pudo guardar el cambio");
        }
    }

    const actualizarCantidad = async (detalleId: number, cantidad: number) => {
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

    return (
        <div className="min-h-screen bg-slate-50 p-3 sm:p-4 md:p-6">
            <div className="max-w-7xl mx-auto space-y-6">
                <div className="bg-white rounded-3xl p-5 shadow-sm border">
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => navigate("/listas")}
                                className="w-12 h-12 flex items-center justify-center rounded-2xl border border-gray-200 hover:bg-gray-100 cursor-pointer"
                            >
                                <ArrowLeft size={22} />
                            </button>
                            <div className="shrink-0 w-12 h-12 bg-blue-100 text-blue-700 rounded-2xl flex justify-center items-center">
                                <ListCheck size={38}/>
                            </div>
                            <div>
                                <span className="inline-flex items-center rounded-full bg-blue-50 text-blue-700 px-3 py-1 text-sm font-medium">
                                    {sucursal?.nombre}
                                </span>
                                <h1 className="text-xl sm:text-2xl md:text-3xl font-bold mt-1">
                                    Surtido de Productos
                                </h1>
                            </div>
                        </div>
                        <button className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-2xl font-semibold cursor-pointer"  disabled={confirmando} onClick={autoSurtir}>
                            Auto Surtir
                        </button>
                    </div>
                </div>
                <div className="bg-white rounded-3xl border border-slate-200 p-4 shadow-sm">
                    <div className="flex items-center justify-between mb-3">
                        <div>
                            <p className="text-sm text-slate-500">
                                Resumen
                            </p>
                            <p className="text-2xl font-bold text-slate-800">
                                {productos.length} Productos
                            </p>
                        </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        <div className="rounded-2xl bg-green-50 p-3 text-center">
                            <Check className="mx-auto md:text-3xl mb-1 text-green-600" size={20}/>
                            <p className="text-xl md:text-3xl font-bold text-green-700">{completos}</p>
                            <p className="text-xs md:text-xl text-green-700">Completo</p>
                        </div>
                        <div className="rounded-2xl bg-yellow-50 p-3 text-center">
                            <SquareSlash className="mx-auto md:text-3xl mb-1 text-yellow-600" size={20}/>
                            <p className="text-xl md:text-3xl font-bold text-yellow-700">{parciales}</p>
                            <p className="text-xs md:text-xl text-yellow-700">Parciales</p>
                        </div>
                        <div className="rounded-2xl bg-red-50 p-3 text-center">
                            <CircleX className="mx-auto md:text-3xl mb-1 text-red-600" size={20}/>
                            <p className="text-xl md:text-3xl font-bold text-red-700">{pendientes}</p>
                            <p className="text-xs md:text-xl text-red-700">Pendientes</p>
                        </div>
                    </div>
                </div>
                <div className="sticky top-0 z-20 bg-gray-100 py-2">
                    <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2"/>
                        <input
                            disabled={confirmando}
                            ref={inputBusqueda}
                            placeholder="Buscar producto..."
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            className="w-full border rounded-2xl px-4 py-3 bg-white pl-12"
                        />
                    </div>
                </div>
                {loading ? (
                    <div className="bg-white rounded-3xl p-10 text-center">
                        Cargando...
                    </div>
                ) : (
                    <div className="space-y-2">
                        {productosFiltrados.map((producto) => {
                            const completo =
                                producto.cantidad_surtida >=
                                producto.solicitado;
                            const parcial =
                                producto.cantidad_surtida > 0 &&
                                producto.cantidad_surtida <
                                    producto.solicitado;
                            const porcentaje =
                                producto.solicitado === 0
                                    ? 0
                                    : Math.round(
                                        (producto.cantidad_surtida /
                                            producto.solicitado) *
                                                100
                                    );

                            const colorDisponible =
                                    producto.disponible === 0
                                        ? "text-red-600"
                                        :producto.disponible < producto.solicitado
                                            ? "text-yellow-600"
                                            : "text-green-600";
                            const faltante = Math.max(
                                producto.solicitado - producto.cantidad_surtida, 0
                            )

                            
                            return (
                                <div
                                    key={producto.id}
                                    className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 p-4 sm:p-5 md:p-6"
                                >
                                    <div className="flex justify-between items-start">

                                    <div>
                                        <h3 className="text-xl sm:text-2xl font-bold text-slate-800">
                                            {producto.nombre}
                                        </h3>
                                        <p className="text-xs text-slate-400 font-mono">
                                            #{producto.codigo_barras}
                                        </p>
                                    </div>
                                    <div className="mt-3 flex items-center gap-2">
                                        {completo && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                                                <Check size={14}/>
                                                Completo
                                            </span>
                                        )}
                                        {parcial && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-3 py-1 text-xs font-semibold text-yellow-700">
                                                <SquareSlash size={14}/>
                                                Parcial
                                            </span>
                                        )}
                                        {!completo && !parcial && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                                                <CircleX size={14}/>
                                                Pendiente
                                            </span>
                                        )}
                                    </div>
                                        
                                    </div>
                                    <div className="mb-1 flex flex-wrap items-center gap-4">
                                        <p>
                                            <span className="text-slate-500">
                                                Solicitado
                                            </span>
                                            <span className="font-bold ml-1">
                                                {producto.solicitado}
                                            </span>
                                        </p>
                                        <p>
                                            <span className="text-slate-500">
                                                Disponible
                                            </span>
                                            <span className={`font-bold ml-1 ${colorDisponible}`}>
                                                {producto.disponible}
                                            </span>
                                        </p>
                                        <p className="text-sm">
                                            <span className="text-slate-500">
                                                Faltan
                                            </span>
                                            <span className="font-bold ml-1 text-red-600">
                                                {faltante}
                                            </span>
                                        </p>
                                        
                                    </div>
                                    <div className="mt-3">
                                        <div className="mb-2 flex items-center justify-between">
                                            <p className="mt-2 text-sm text-slate-500">
                                                {producto.cantidad_surtida} de {producto.solicitado} {producto.unidad_stock}(s)
                                            </p>
                                            <span
                                                className={`text-lg font-bold ${
                                                    completo
                                                        ? "text-green-600"
                                                        : parcial
                                                        ? "text-yellow-600"
                                                        : "text-red-600"
                                                }`}
                                            >
                                                {porcentaje}%
                                            </span>
                                            
                                        </div>
                                        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200">
                                            <div className={`h-full rounded-full transition-all duration-300 ${
                                                completo
                                                    ? "bg-green-500"
                                                    : parcial
                                                    ? "bg-yellow-500"
                                                    : "bg-red-500"
                                            }`}
                                            style={{width: `${Math.min(porcentaje, 100)}%`}}
                                            />
                                            
                                        </div>
                                    </div>
                                    <div className="mb-1">
                                        <div className="mt-4 flex items-center justify-center gap-3 sm:justify-start">
                                            <button
                                                disabled={confirmando}
                                                onClick={() => 
                                                    actualizarCantidad(
                                                        producto.id,
                                                        Math.max(
                                                            producto.cantidad_surtida - 1,
                                                            0
                                                        )
                                                    )
                                                }
                                                className="w-11 h-11 flex items-center justify-center rounded-xl bg-red-100 text-red-700 font-bold text-xl hover:bg-red-200 cursor-pointer"
                                            >
                                                <Minus size={20}/>
                                            </button>
                                            <div>
                                            <input 
                                                disabled={confirmando}
                                                type="number"
                                                min={0}
                                                onClick={(e) => e.currentTarget.select()}
                                                onFocus={(e) => e.currentTarget.select()}
                                                onChange={(e) => actualizarCantidad(
                                                    producto.id,
                                                    Math.min(
                                                        Number(e.target.value),
                                                        producto.disponible
                                                    )
                                                )}
                                                max={producto.disponible}
                                                value={producto.cantidad_surtida}
                                                className="w-28 sm:w-32 h-12 text-center text-2xl font-bold border border-slate-300 rounded-2xl bg-slate-50 shadow-sm focus:ring-4 focus:ring-blue-100 focus:border-blue-500"
                                            />
                                            </div>
                                            <button
                                                disabled={confirmando}
                                                onClick={() => actualizarCantidad(
                                                    producto.id,
                                                    Math.min(
                                                        producto.cantidad_surtida + 1,
                                                        producto.disponible
                                                    )
                                                )}
                                                className="w-11 h-11 flex items-center justify-center rounded-xl bg-green-100 text-green-700 font-bold text-xl hover:bg-green-200 cursor-pointer"
                                            >
                                                <Plus size={20}/>
                                            </button>
                                        </div>
                                        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <button
                                                onClick={() => 
                                                    actualizarCantidad(
                                                        producto.id,
                                                        producto.solicitado
                                                    )
                                                }
                                                className="flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-4 py-3 text-white font-semibold shadow-sm hover:bg-green-700 transition-colors cursor-pointer"
                                            >
                                                <Check size={18}/>
                                                Completo
                                            </button>
                                            <button 
                                                onClick={() => {
                                                    actualizarCantidad(
                                                        producto.id,
                                                        Math.min(
                                                            producto.solicitado,
                                                            producto.disponible
                                                        )
                                                    )
                                                }}
                                                className="rounded-2xl bg-slate-100 px-4 py-3 text-slate-700 font-semibold hover:bg-slate-200 transition-colors cursor-pointer"
                                            >
                                                Surtir máximo
                                            </button>
                                            {producto.cantidad_surtida > 0 &&(
                                            <button
                                                onClick={() =>
                                                    actualizarCantidad(producto.id,0)
                                                }
                                                className="sm:col-span-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-2 text-red-700 font-semibold hover:bg-red-100 transition-colors cursor-pointer"
                                            >
                                                Vaciar surtido
                                            </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
            
            <div className="mt-10 bg-white rounded-3xl border border-slate-200 shadow-sm p-6" ref={footerRef}>
                    <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
                        <div className="mb-2">
                            <h2 className="text-xl font-bold text-slate-800">
                                Resumen del surtido
                            </h2>
                            <p className="text-slate-500">
                                Revisa los resultados antes de finalizar la lista
                            </p>
                        </div>
                        <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2">
                            <ListCheck size={16}/>
                            <span>
                                {productos.length}
                            </span>
                            <span>
                                Productos
                            </span>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            <div className="flex items-center gap-2 rounded-xl bg-green-50 px-4 py-2">
                                <Check size={18}/>
                                <span className="font-semibold">{completos}</span>
                                <span className="text-green-700">Completos</span>
                            </div>
                            <div className="flex items-center gap-2 rounded-xl bg-yellow-50 px-4 py-2">
                                <SquareSlash size={18}/>
                                <span className="font-semibold">{parciales}</span>
                                <span className="text-yellow-700">Parciales</span>
                            </div>
                            <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-2">
                                <CircleX size={18}/>
                                <span className="font-semibold">{pendientes}</span>
                                <span className="text-red-700">Pendientes</span>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <button className="disabled:bg-gray-300 disabled:cursor-not-allowed w-full md:w-72 py-4 rounded-2xl text-lg bg-green-600 hover:bg-green-700 text-white font-bold shadow-lg transition-colors cursor-pointer" onClick={() => setModalFinalizar(true)} disabled={completos === 0 && parciales === 0}>
                                Finalizar surtido
                            </button>
                        </div>
                    </div>
                </div>

            <button
                onClick={() =>
                    footerRef.current?.scrollIntoView({
                        behavior: "smooth",
                        block: "end",
                    })
                }
                className="fixed bottom-6 right-6 z-40 h-16 w-16 rounded-full bg-green-600 text-white shadow-xl hover:bg-green-700 transition flex items-center justify-center cursor-pointer"
            >
                <ListChecks size={30}/>
            </button>
            {modalFinalizar && (
                <div className="fixed inset-0 p-4 sm:p-6 bg-black/40 flex items-center justify-center z-50" onClick={() => {if (!confirmando) {setModalFinalizar(false);}}}>
                    
                    <div className="relative bg-white rounded-3xl p-6 w-full max-w-md animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
                        <button
                            type="button"
                            disabled={confirmando}
                            onClick={() => {
                                if (!confirmando) {
                                    setModalFinalizar(false);
                                }
                            }}
                            className="cursor-pointer absolute top-4 right-4 h-10 w-10 rounded-full flex items-center justify-center hover:bg-slate-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <X size={20}/>
                        </button>
                        <div className="flex flex-col items-center text-center mb-4">
                            <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center">
                                <ListCheck className="text-amber-600" size={34}/>
                            </div>
                            <h2 className="text-2xl font-bold mt-4">
                                Finalizar surtido
                            </h2>
                            <p className="text-slate-500 mt-1">
                                Está acción descontara el inventario
                            </p>
                        </div>
                        <div className="border-y py-3 my-4">
                            <div className="flex justify-between">
                                <span className="flex"> <Check className="text-green-700 font-bold" size={22}/> Completos</span>
                                <span className="text-green-700 font-bold">{completos}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="flex"><SquareSlash className="text-yellow-700 font-bold" size={22}/> Parciales</span>
                                <span className="text-yellow-700 font-bold">{parciales}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="flex"><CircleX className="font-bold text-red-700" size={22}/>  Sin surtir</span>
                                <span className="font-bold text-red-700">{pendientes}</span>
                            </div>
                        </div>
                        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-3 my-4 text-yellow-800 font-semibold">
                            <p>
                                Al confirmar:
                            </p>
                            <p>
                                • Se descontará el inventario.
                            </p>
                            <p>
                                • La listá quedará como surtida.
                            </p>
                            <p>
                                • Esta acción no puede deshacerse.
                            </p>
                        </div>
                        {hayPendientes && (
                            <div className="bg-red-50 border border-red-200 rounded-2xl p-3 my-4 text-red-800 font-semibold">
                                <p className="flex gap-2 text-center"><TriangleAlert/> Hay {pendientes} productos sin surtir</p>
                                <p>¿Deseas finalizar de todas formas?</p>
                            </div>
                        )}
                        <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3">
                            <button
                                disabled={confirmando}
                                onClick={() => setModalFinalizar(false)}
                                className="flex-1 px-4 py-3 rounded-2xl border hover:bg-gray-50 cursor-pointer"
                            >
                                Cancelar
                            </button>
                            <button 
                                onClick={confirmarLista}
                                disabled={confirmando}
                                className="flex-1 px-4 py-3 text-lg font-bold rounded-2xl bg-green-600 text-white hover:bg-green-700 cursor-pointer"
                            >
                                {confirmando ? "Finalizando..." : "Confirmar"}
                            </button>
                            
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}