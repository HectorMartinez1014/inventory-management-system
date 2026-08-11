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
    const productoRef = useRef<Map<number, HTMLDivElement>>(new Map());
    const footerRefs = useRef<HTMLDivElement>(null);
    const [userId, setUserId] = useState<string | null>(null);

    const [modalSeleccionProducto, setModalSeleccionProducto] = useState<ProductoSurtido | null>(null);
    const [presentaciones, setPresentaciones] = useState<ProductoPresentacion[]>([]);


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

    const obtenerProductos = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        const { data, error } = await supabase
            .from("vista_surtido")
            .select("*")
            .eq("lista_id", id)
            .order("nombre");

        if (!error) {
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
        if (!userId) return;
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
            toast.error("No se pudo guardar el cambio");
        }
    }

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
                    <div className="space-y-2"
                    >
                        {normales.map((producto) => (
                            <div key={producto.id} ref={(el) => {
                                if (el) productoRef.current.set(producto.id, el);
                                else productoRef.current.delete(producto.id);
                            }}>
                                <TarjetaProductoSurtido
                                    producto={producto}
                                    confirmando={confirmando}
                                    actualizarCantidad={actualizarCantidad}
                                    onCambiarProducto={abrirSelectorProducto}
                                />
                            </div>
                        ))}
                        {agregados.length > 0 && (
                            <>
                                <div className="my-10">
                                    <div className="flex items-center gap-3 mb-5">
                                        <div className="h-px flex-1 bg-orange-300"/>
                                        <span className="rounded-full bg-orange-100 text-orange-700 px-4 py-2 font-medium text-center">
                                            Productos agregados o modificados durante el surtido
                                        </span>
                                        <div className="h-px flex-1 bg-orange-300" />
                                    </div>
                                    {agregados.map((producto) => (
                                        <div key={producto.id} ref={(el) => {
                                        if (el) productoRef.current.set(producto.id, el);
                                        else productoRef.current.delete(producto.id);
                                    }}>
                                        <TarjetaProductoSurtido
                                            producto={producto}
                                            confirmando={confirmando}
                                            actualizarCantidad={actualizarCantidad}  
                                            onCambiarProducto={abrirSelectorProducto}
                                        />
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
            
            <div className="mt-10 bg-white rounded-3xl border border-slate-200 shadow-sm p-6" ref={footerRefs}>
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

                className="fixed bottom-6 right-6 z-40 h-16 w-16 rounded-full bg-green-600 text-white shadow-xl hover:bg-green-700 transition flex items-center justify-center cursor-pointer"
                onClick={() => {
                    if (!hayPendientes) {
                        footerRefs.current?.scrollIntoView({
                            behavior: "smooth",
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
                                block: "center",
                            });
                    }
                }}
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
            <ModalSeleccionPresentacion
                abierto={!!modalSeleccionProducto}
                productoActual={modalSeleccionProducto}
                opciones={presentaciones}
                onClose={() => setModalSeleccionProducto(null)}
                onSeleccionar={cambiarProducto}
            />
        </div>
    )
}