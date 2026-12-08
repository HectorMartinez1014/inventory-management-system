import { supabase } from "../lib/supabase";
import type { ItemCompra, ProductoCompra, Proveedor, PreciosProveedor } from "../types"
import { useEffect, useState, useRef, useCallback } from "react"
import toast from "react-hot-toast";
import ModalProducto from "../components/modalProducto";
import { Pencil, Trash2, StickyNote, Laptop, History, Search, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useNavigationGuard } from "../context/useNavigationGuard";
import { useAuth } from "../context/useAuth";

type PrecioProductoRPC = {
    id: number;
    proveedor_id: number;
    precio: number;
    proveedor_nombre: string;
};

export default function Compras() {
    const { esAdmin } = useAuth();
    const [items, setItems] = useState<ItemCompra[]>([]);
    const [busqueda, setBusqueda] = useState("");
    const [resultados, SetResultados] = useState<ProductoCompra[]>([]);
    const [indiceSeleccionado, setIndiceSeleccionado] = useState(0);
    const [proveedorId, setProveedorId] = useState<number | null>(null);
    const [proveedores, setProveedores] = useState<Proveedor[]>([]);
    const [modalOpen, setModalOpen] = useState(false);
    const [productoSeleccionado, setProductoSeleccionado] = useState<ProductoCompra | null>(null);
    const [precioModal, setPrecioModal] = useState(0);
    const [cantidadModal, setCantidadModal] = useState(1);
    const [pesoTotalModal, setPesoTotalModal] = useState<number | null>(null);
    const [otrosPrecios, setOtrosPrecios] = useState<PreciosProveedor[]>([]);
    const cargandoRef = useRef(false);
    const [guardandoCompra, setGuardandoCompra] = useState(false);
    const inputBusquedaRef = useRef<HTMLInputElement>(null);
    const [modoEdicion, setModoEdicion] = useState(false);
    const [folio, setFolio] = useState("");
    const [observaciones, setObservaciones] = useState("");
    const [mostrarObservaciones, setMostrarObservaciones] = useState(false);
    const [busquedaProducto, setBusquedaProducto] = useState("");
    const [modalBuscarOpen, setModalBuscarOpen] = useState(false);
    const inputBuscarProductoRef = useRef<HTMLInputElement>(null);
    const { setHayCambiosSinGuardar } = useNavigationGuard();
    const inputProveedorRef = useRef<HTMLSelectElement>(null);
    const [cargandoPrecio, setCargandoPrecio] = useState(false);
    const [buscandoProductos, setBuscandoProductos] = useState(false);

    const solicitudBusquedaRef = useRef(0);
    const solicitudPrecioRef = useRef(0);
    const modalOperacionRef = useRef(false);
    const confirmandoRef = useRef(false);
    const navigate = useNavigate();

    const abrirModal = async (producto: ProductoCompra) => {
        if (!proveedorId) {
            toast.error("Debes seleccionar un proveedor");
            return;
        }

        // Evitar abrir más de un modal simultáneamente.
        if (modalOperacionRef.current) return;

        modalOperacionRef.current = true;
        confirmandoRef.current = false;

        const solicitud = ++solicitudPrecioRef.current;
        const proveedorSeleccionado = proveedorId;

        setModoEdicion(false);
        setProductoSeleccionado(producto);
        setCantidadModal(1);
        setPesoTotalModal(null);
        setOtrosPrecios([]);
        setPrecioModal(0);

        setCargandoPrecio(true);
        setModalOpen(true);

        try {
            const { data, error } = await supabase.rpc(
                "obtener_ultimos_precios_producto",
                {
                    p_producto_id: producto.id
                }
            );

            if (solicitud !== solicitudPrecioRef.current) return;

            if (error) throw error;

            const preciosUnicos: PreciosProveedor[] = (
                (data ?? []) as PrecioProductoRPC[]
            ).map((p) => ({
                id: p.id,
                proveedor_id: p.proveedor_id,
                precio: Number(p.precio),
                proveedores: {
                    nombre: p.proveedor_nombre
                }
            }));

            setOtrosPrecios(preciosUnicos);

            const precioProveedor = preciosUnicos.find(
                p => Number(p.proveedor_id) === Number(proveedorSeleccionado)
            );

            if (precioProveedor) {
                setPrecioModal(precioProveedor.precio);
            }
        } catch (error) {
            if (solicitud !== solicitudPrecioRef.current) return;

            console.error("Error al cargar precios:", error);
            toast.error("No se pudieron cargar los precios anteriores. Verifica el precio antes de agregar.");
        } finally {
            if (solicitud === solicitudPrecioRef.current) {
                setCargandoPrecio(false);
            }
        }
    };

    const guardarPrecio = async (nuevoPrecio: number) => {
        if (!productoSeleccionado || !proveedorId) {
            throw new Error("No hay producto o proveedor seleccionado");
        }

        const precioActual = otrosPrecios.find(
            p => p.proveedor_id === proveedorId
        );

        if (precioActual && Number(precioActual.precio) === nuevoPrecio) {
            return;
        }

        const { error } = await supabase
            .from("precios_producto")
            .insert({
                producto_id: productoSeleccionado.id,
                proveedor_id: proveedorId,
                precio: nuevoPrecio
            });

        if (error) throw error;
    };

    const agregarProducto = (producto: ProductoCompra) => {
        abrirModal(producto);
    };

    const buscarPorCodigo = async (codigo: string) => {
        if (cargandoRef.current || modalOperacionRef.current) return;

        cargandoRef.current = true;
        setBusqueda("");

        try {
            const { data, error } = await supabase
                .from("productos")
                .select(`
                    id,
                    codigo_barras,
                    nombre,
                    impuesto,
                    usa_impuesto,
                    requiere_peso,
                    unidad_compra
                `)
                .eq("codigo_barras", codigo)
                .maybeSingle();

            if (error) {
                toast.error("Error al buscar producto", {
                    id: "error-busqueda-codigo",
                });
                return;
            }

            if (!data) {
                toast.error("Producto no encontrado", {
                    id: "producto-no-encontrado",
                });

                setTimeout(() => {
                    inputBusquedaRef.current?.focus();
                    inputBusquedaRef.current?.select();
                }, 0);

                return;
            }

            SetResultados([]);
            setIndiceSeleccionado(0);

            agregarProducto(data);

        } finally {
            cargandoRef.current = false;
        }
    };

    const confirmarAgregar = async (nuevoPrecio: number) => {
        if (!productoSeleccionado || confirmandoRef.current) return;
        if (!Number.isFinite(Number(nuevoPrecio)) || Number(nuevoPrecio) <= 0) {
            toast.error("El precio debe ser mayor a $0");
            return;
        }
        confirmandoRef.current = true;

        try {
            await guardarPrecio(nuevoPrecio);

            const producto = productoSeleccionado;
            const cantidad = cantidadModal;
            const peso = pesoTotalModal;
            const edicion = modoEdicion;

            setItems(prev => {
                const existe = prev.some(
                    item => item.producto_id === producto.id
                );

                if (existe) {
                    return prev.map(item => {
                        if (item.producto_id !== producto.id) return item;

                        return {
                            ...item,
                            cantidad_compra: edicion
                                ? cantidad
                                : item.cantidad_compra + cantidad,
                            peso_total: peso,
                            precio: nuevoPrecio,
                        };
                    });
                }

                return [
                    ...prev,
                    {
                        producto_id: producto.id,
                        producto,
                        nombre: producto.nombre,
                        codigo_barras: producto.codigo_barras ?? "",
                        cantidad_compra: cantidad,
                        peso_total: peso,
                        precio: nuevoPrecio,
                    },
                ];
            });

            cerrarModal();

        } catch (error) {
            console.error("Error al agregar producto:", error);
            toast.error("No se pudo agregar el producto");
            confirmandoRef.current = false;
            throw error;
        }
    };

    const eliminarItem = (index: number) => {
        setItems(items.filter((_, i) => i !== index));
    }

    const total = items.reduce((acc, item) => {
        const subtotal = item.producto.requiere_peso
            ? (item.peso_total ?? 0) * (item.precio ?? 0)
            : item.cantidad_compra * (item.precio ?? 0);
        return acc + subtotal;
    }, 0
    );

    const cerrarModal = () => {
        // Invalidar cualquier consulta de precio que siga pendiente.
        solicitudPrecioRef.current++;

        modalOperacionRef.current = false;
        confirmandoRef.current = false;

        setCargandoPrecio(false);
        setModalOpen(false);

        setTimeout(() => {
            inputBusquedaRef.current?.focus();
            inputBusquedaRef.current?.select();
        }, 0);
    };

    useEffect(() => {
        const obtenerProveedores = async () => {
            const { data, error } = await supabase
                .from("proveedores")
                .select("*")
                .eq("activo", true);

            if (error) {
                toast.error("Error al cargar proveedores");
                return;
            }
            setProveedores(data || []);
        };
        obtenerProveedores();
    }, []);

    useEffect(() => {
        if (!modalBuscarOpen) {
            SetResultados([]);
            setBuscandoProductos(false);
            return;
        }

        const termino = busquedaProducto.trim();

        if (termino.length < 2) {
            SetResultados([]);
            setBuscandoProductos(false);
            return;
        }

        const solicitud = ++solicitudBusquedaRef.current;

        SetResultados([]);
        setIndiceSeleccionado(0);
        setBuscandoProductos(true);

        const timeout = setTimeout(async () => {
            try {
                const { data, error } = await supabase
                    .from("productos")
                    .select(`
                        id,
                        codigo_barras,
                        nombre,
                        impuesto,
                        usa_impuesto,
                        requiere_peso,
                        unidad_compra
                    `)
                    .ilike("nombre", `%${termino}%`)
                    .limit(10);

                if (solicitud !== solicitudBusquedaRef.current) return;

                if (error) throw error;

                SetResultados(data || []);
                setIndiceSeleccionado(0);

            } catch (error) {
                if (solicitud !== solicitudBusquedaRef.current) return;

                console.error("Error al buscar productos:", error);
                SetResultados([]);

            } finally {
                if (solicitud === solicitudBusquedaRef.current) {
                    setBuscandoProductos(false);
                }
            }
        }, 150);

        return () => {
            clearTimeout(timeout);
            solicitudBusquedaRef.current++;
        };

    }, [busquedaProducto, modalBuscarOpen]);

    const registrarCompra = async () => {
        if (!proveedorId) {
            toast.error("Selecciona un proveedor");
            return;
        }
        if (items.length === 0) {
            toast.error("No hay productos");
            return;
        }

        try {
            setGuardandoCompra(true);
            const detalles = items.map(item => ({
                producto_id: item.producto_id,
                cantidad: item.cantidad_compra,
                peso_total: item.peso_total,
                precio: item.precio ?? 0
            }));

            const { error } = await supabase.rpc("registrar_compra", {
                p_proveedor_id: proveedorId,
                p_detalles: detalles,
                p_observaciones: observaciones || null,
                p_folio: folio || null

            });

            if (error) throw error;

            toast.success("Compra registrada");

            setItems([]);
            setBusqueda("");
            SetResultados([]);
            setProductoSeleccionado(null);
            setPrecioModal(0);
            setCantidadModal(1);
            setFolio("")
            setObservaciones("")
        } catch (err) {
            console.error(err);
            toast.error("Error al registrar compra");
        } finally {
            setGuardandoCompra(false);
        }
    };

    const abrirBusquedaProductos = useCallback(() => {
        if (!proveedorId) {
            toast.error("Debes seleccionar un proveedor");
            return;
        }

        setBusqueda("");
        SetResultados([]);
        setIndiceSeleccionado(0);
        setModalBuscarOpen(true);

        setTimeout(() => {
            inputBuscarProductoRef.current?.focus();
        }, 100);
    }, [proveedorId]);

    const cerrarBusquedaProductos = () => {
        setModalBuscarOpen(false);
        setBusquedaProducto("");
        SetResultados([]);
        setIndiceSeleccionado(0);

        setTimeout(() => {
            inputBusquedaRef.current?.focus();
        }, 100);
    };

    useEffect(() => {
        setHayCambiosSinGuardar(items.length > 0);

        return () => {
            setHayCambiosSinGuardar(false);
        };
    }, [items.length, setHayCambiosSinGuardar]);

    useEffect(() => {
        const manejarAtajos = (event: KeyboardEvent) => {
            if (event.key === "F11") {
                event.preventDefault();
                if (modalOpen || modalBuscarOpen) return;

                abrirBusquedaProductos();
            }
        };
        window.addEventListener("keydown", manejarAtajos);
        return () => {
            window.removeEventListener("keydown", manejarAtajos);
        };
    }, [modalOpen, modalBuscarOpen, proveedorId, abrirBusquedaProductos])

    useEffect(() => {
        if (items.length === 0) return;

        const advertirSalida = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            event.returnValue = "";
        };

        window.addEventListener("beforeunload", advertirSalida);

        return () => {
            window.removeEventListener("beforeunload", advertirSalida);
        };
    }, [items.length]);


    return (
        <>
            <div className="md:hidden flex-1 flex items-center justify-center p-6">
                <div className="bg-white rounded-3xl shadow-md p-8 text-center max-w-sm">
                    <div className="mb-4">
                        <Laptop size={50} />
                    </div>
                    <h2 className="text-xl font-bold text-gray-800 mb-3">
                        Módulo no disponible
                    </h2>
                    <p className="text-gray-500">
                        El registro de compras está diseñado para utilizarse en computadoras para una mejor experiencia.
                    </p>
                    <div className="flex justify-center mt-5">

                        {esAdmin && (
                            <button
                                type="button"
                                onClick={() => navigate("/compras/historial")}
                                className="flex items-center gap-2 rounded-xl border border-gray-200 text-base bg-white px-6 py-4.5 font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer"
                            >
                                <History size={22} />
                                Historial de compras
                            </button>
                        )}
                    </div>
                </div>
            </div>
            <div className="hidden h-[calc(100vh-48px)] md:flex flex-col overflow-hidden">
                <div className="p-4 flex flex-col h-full gap-4 overflow-hidden pb-10">
                    <div className="bg-white p-4 rounded-2xl shadow-md space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h1 className="text-lg font-bold text-gray-900">
                                    Registrar compra
                                </h1>
                                <p className="text-sm text-gray-500">
                                    Agrega los productos de la compra
                                </p>
                            </div>
                            {esAdmin && (
                                <button
                                    type="button"
                                    onClick={() => navigate("/compras/historial")}
                                    className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer"
                                >
                                    <History size={17} />
                                    Historial de compras
                                </button>
                            )}
                        </div>
                        <div className="flex gap-4 items-end">
                            <div className="relative flex gap-2 flex-1">
                                <input
                                    ref={inputBusquedaRef}
                                    disabled={!proveedorId}
                                    autoFocus
                                    type="text"
                                    autoComplete="off"
                                    className={`min-w-0 flex-1 rounded-xl border p-3 text-lg outline-none transition ${!proveedorId
                                        ? "cursor-not-allowed border-gray-200 bg-gray-100"
                                        : "border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                        }`}
                                    placeholder={
                                        !proveedorId
                                            ? "Primero selecciona un proveedor..."
                                            : "Escanea o ingresa el código de barras..."
                                    }
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                    onKeyDown={async (e) => {
                                        if (e.key !== "Enter") return;

                                        e.preventDefault();

                                        const codigo = busqueda.trim();

                                        if (!codigo || cargandoRef.current) return;

                                        await buscarPorCodigo(codigo);
                                    }}
                                />

                                <button
                                    type="button"
                                    onClick={abrirBusquedaProductos}
                                    disabled={!proveedorId}
                                    className="cursor-pointer flex shrink-0 items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <Search size={18} />
                                    <span>Buscar producto</span>
                                    <kbd className="hidden rounded-md border border-blue-200 bg-white px-1.5 py-0.5 text-xs font-semibold sm:inline">
                                        F11
                                    </kbd>
                                </button>
                            </div>
                            <div className="w-64">
                                <label className="mb-1 block text-xs font-semibold text-gray-500">
                                    Proveedor
                                </label>

                                <select
                                    ref={inputProveedorRef}
                                    value={proveedorId ?? ""}
                                    onChange={(e) => {
                                        const nuevoProveedor = Number(e.target.value);

                                        if (!nuevoProveedor) {
                                            setProveedorId(null);
                                            return;
                                        }

                                        if (items.length > 0) {
                                            const confirmar = confirm(
                                                "Cambiar proveedor eliminará los productos actuales. ¿Continuar?"
                                            );

                                            if (!confirmar) return;

                                            setItems([]);
                                        }

                                        setProveedorId(nuevoProveedor);
                                        setBusqueda("");

                                        setTimeout(() => {
                                            inputBusquedaRef.current?.focus();
                                        }, 100);
                                    }}
                                    className="w-full cursor-pointer rounded-xl border border-gray-300 bg-white p-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                >
                                    <option value="">Selecciona un proveedor</option>

                                    {proveedores.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.nombre}
                                        </option>
                                    ))}
                                </select>

                            </div>
                        </div>
                        <div className="flex items-end justify-between gap-4">
                            <div className="w-52">
                                <label className="text-xs text-gray-500 mb-1 block">Folio</label>
                                <input
                                    type="text"
                                    value={folio}
                                    onChange={(e) => setFolio(e.target.value)}
                                    placeholder="Ej. FAC-2031"
                                    className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>


                            <button
                                type="button"
                                onClick={() => setMostrarObservaciones(prev => !prev)}
                                className="self-start flex items-center gap-2 px-3 py-2 rounded-xl border bg-white hover:bg-gray-50 text-sm font-medium text-gray-700 transition cursor-pointer"
                            >
                                <StickyNote size={16} />

                                {mostrarObservaciones
                                    ? "Ocultar observaciones"
                                    : "Agregar observaciones"}
                            </button>
                        </div>
                        {mostrarObservaciones && (
                            <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                                <textarea
                                    value={observaciones}
                                    onChange={(e) => setObservaciones(e.target.value)}
                                    placeholder="Escribe alguna observación sobre la compra"
                                    rows={3}
                                    className="w-full p-3 border rounded-xl outline-none resize-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        )}

                    </div>
                    <div className="flex-1 mt-4 bg-white rounded-2xl shadow-md flex flex-col min-h-0">
                        {items.length === 0 ? (
                            <p className="text-gray-400 text-center mt-10">
                                No hay productos
                            </p>
                        ) : (
                            <div className="flex flex-col h-full min-h-0">
                                <div className="grid grid-cols-6 gap-2 items-center px-4 py-2 bg-slate-50 border-b border-slate-200 font-bold uppercase tracking-wide text-slate-500">
                                    <span className="col-span-2">Producto</span>
                                    <span className="text-center">Cantidad</span>
                                    <span className="text-center">Precio</span>
                                    <span className="text-center">Subtotal</span>
                                    <span></span>
                                </div>
                                <div className="flex-1 overflow-y-auto">
                                    {items.map((item, i) => (
                                        <div
                                            key={i}
                                            className={`grid grid-cols-6 gap-2 items-center px-4 py-3 hover:bg-blue-50 transition ${i % 2 === 0 ? "bg-white" : "bg-blue-50/50"
                                                }`}
                                        >
                                            <span className="col-span-2 font-semibold text-slate-800">
                                                {item.nombre}
                                            </span>

                                            <span className="text-center font-medium text-slate-700">
                                                {item.cantidad_compra} {item.producto.unidad_compra}{item.cantidad_compra != 1 && (item.producto.unidad_compra != "kg") ? "s" : ""}
                                                {item.peso_total && (
                                                    <div className="text-xs text-gray-500">
                                                        {item.peso_total.toFixed(2)} kg
                                                    </div>
                                                )}
                                            </span>

                                            <span className="text-center font-medium text-slate-700">
                                                ${item.precio?.toFixed(2)}
                                            </span>
                                            <span className="text-center font-bold text-green-700">
                                                ${
                                                    (
                                                        item.producto.requiere_peso
                                                            ? (item.peso_total ?? 0) * (item.precio ?? 0)
                                                            : item.cantidad_compra * (item.precio ?? 0)
                                                    ).toFixed(2)
                                                }
                                            </span>
                                            <div className="flex items-center justify-center gap-2">
                                                <button
                                                    onClick={() => {
                                                        const producto = item.producto;

                                                        if (!producto || modalOperacionRef.current) return;

                                                        modalOperacionRef.current = true;
                                                        confirmandoRef.current = false;

                                                        setModoEdicion(true);
                                                        setCargandoPrecio(false);
                                                        setOtrosPrecios([]);
                                                        setProductoSeleccionado(producto);
                                                        setPrecioModal(item.precio ?? 0);
                                                        setCantidadModal(item.cantidad_compra ?? 1);
                                                        setPesoTotalModal(item.peso_total ?? null);
                                                        setModalOpen(true);
                                                    }}
                                                    className="bg-blue-100 w-8 h-8 flex items-center justify-center rounded-lg text-blue-600 hover:bg-blue-200 transition cursor-pointer"
                                                >
                                                    <Pencil size={16} />
                                                </button>
                                                <button
                                                    onClick={() => eliminarItem(i)}
                                                    className="bg-red-100 w-8 h-8 flex items-center justify-center rounded-lg text-red-500 hover:bg-red-200 hover:text-red-700 transition cursor-pointer"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="bg-white p-4 rounded-2xl shadow-md flex justify-between items-center">
                        <h2 className="text-xl font-bold">
                            Total: ${total.toFixed(2)}
                        </h2>
                        <button
                            onClick={registrarCompra}
                            disabled={guardandoCompra}

                            className={`px-6 py-2 rounded-xl font-semibold transition
                                ${guardandoCompra
                                    ? "bg-gray-400 cursor-not-allowed text-white"
                                    : "bg-green-600 hover:bg-green-700 text-white cursor-pointer"
                                }`}
                        >
                            {guardandoCompra ? "Registrando..." : "Registrar Compra"}
                        </button>
                    </div>
                </div>
                {modalBuscarOpen && (
                    <div
                        className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4"
                        onMouseDown={(e) => {
                            if (e.target === e.currentTarget) {
                                cerrarBusquedaProductos();
                            }
                        }}
                    >
                        <div className="flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                            <div className="flex items-center justify-between border-b border-slate-100 p-5">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900">
                                        Buscar producto
                                    </h2>
                                    <p className="mt-1 text-sm text-slate-500">
                                        Busca por nombre y selecciona el producto que necesitas.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={cerrarBusquedaProductos}
                                    className="cursor-pointer flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="border-b border-slate-100 p-5">
                                <div className="relative">
                                    <Search
                                        size={19}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                    />

                                    <input
                                        ref={inputBuscarProductoRef}
                                        type="text"
                                        autoComplete="off"
                                        value={busquedaProducto}
                                        onChange={(e) => setBusquedaProducto(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === "Escape") {
                                                cerrarBusquedaProductos();
                                                return;
                                            }

                                            if (e.key === "ArrowDown" && resultados.length > 0) {
                                                e.preventDefault();
                                                setIndiceSeleccionado((prev) =>
                                                    prev < resultados.length - 1 ? prev + 1 : prev
                                                );
                                            }

                                            if (e.key === "ArrowUp" && resultados.length > 0) {
                                                e.preventDefault();
                                                setIndiceSeleccionado((prev) =>
                                                    prev > 0 ? prev - 1 : 0
                                                );
                                            }

                                            if (e.key === "Enter" && resultados.length > 0) {
                                                e.preventDefault();

                                                const seleccionado = resultados[indiceSeleccionado];

                                                if (seleccionado) {
                                                    setModalBuscarOpen(false);
                                                    setBusquedaProducto("");
                                                    SetResultados([]);
                                                    setIndiceSeleccionado(0);
                                                    agregarProducto(seleccionado);
                                                }
                                            }
                                        }}
                                        placeholder="Escribe el nombre del producto..."
                                        className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                    />
                                </div>
                            </div>

                            <div className="min-h-0 flex-1 overflow-y-auto p-3">
                                {busquedaProducto.trim().length < 2 ? (
                                    <div className="flex flex-col items-center justify-center py-12 text-center">
                                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                                            <Search size={22} />
                                        </div>

                                        <p className="font-medium text-slate-600">
                                            Busca un producto por su nombre
                                        </p>

                                        <p className="mt-1 text-sm text-slate-400">
                                            Escribe al menos 2 caracteres.
                                        </p>
                                    </div>
                                ) : buscandoProductos ? (
                                    <div className="flex flex-col items-center justify-center py-12 text-center">
                                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                            <Search size={22} className="animate-pulse" />
                                        </div>

                                        <p className="font-medium text-slate-600">
                                            Buscando productos...
                                        </p>

                                        <p className="mt-1 text-sm text-slate-400">
                                            Espera un momento.
                                        </p>
                                    </div>
                                ) : resultados.length > 0 ? (
                                    <div className="space-y-1">
                                        {resultados.map((producto, index) => (
                                            <button
                                                key={producto.id}
                                                type="button"
                                                onClick={() => {
                                                    setModalBuscarOpen(false);
                                                    setBusquedaProducto("");
                                                    SetResultados([]);
                                                    setIndiceSeleccionado(0);
                                                    agregarProducto(producto);
                                                }}
                                                className={`cursor-pointer flex w-full items-center justify-between gap-3 rounded-xl p-3 text-left transition ${index === indiceSeleccionado
                                                        ? "bg-blue-50 ring-1 ring-blue-200"
                                                        : "hover:bg-slate-50"
                                                    }`}
                                            >
                                                <div className="min-w-0">
                                                    <p className="truncate font-semibold text-slate-800">
                                                        {producto.nombre}
                                                    </p>

                                                    <p className="mt-1 text-xs text-slate-500">
                                                        Código: {producto.codigo_barras || "Sin código"}
                                                    </p>
                                                </div>

                                                <div className="flex shrink-0 items-center gap-2">
                                                    <span className="text-xs text-slate-400">
                                                        {producto.unidad_compra}
                                                    </span>

                                                    <Search
                                                        size={16}
                                                        className="text-slate-400"
                                                    />
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-12 text-center">
                                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                                            <Search size={22} />
                                        </div>

                                        <p className="font-medium text-slate-600">
                                            No se encontraron productos
                                        </p>

                                        <p className="mt-1 text-sm text-slate-400">
                                            Intenta con otro nombre.
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                                <span className="text-xs text-slate-400">
                                    ↑ ↓ para navegar · Enter para seleccionar
                                </span>

                                <button
                                    type="button"
                                    onClick={cerrarBusquedaProductos}
                                    className="cursor-pointer rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-200"
                                >
                                    Cerrar
                                </button>
                            </div>
                        </div>
                    </div>
                )}
                <ModalProducto
                    key={productoSeleccionado?.id ?? "sin-producto"}
                    open={modalOpen}
                    producto={productoSeleccionado}
                    proveedorId={proveedorId}
                    precio={precioModal}
                    cantidadCompra={cantidadModal}
                    pesoTotal={pesoTotalModal}
                    otrosPrecios={otrosPrecios}
                    setPrecio={setPrecioModal}
                    setCantidad={setCantidadModal}
                    setPesoTotal={setPesoTotalModal}
                    onClose={cerrarModal}
                    onConfirm={confirmarAgregar}
                    precioCargando={cargandoPrecio}
                />
            </div>
        </>
    );
}