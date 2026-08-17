import { supabase } from "../lib/supabase";
import type { ItemCompra, Producto, Proveedor, PreciosProveedor } from "../types"
import { useEffect, useState, useRef } from "react"
import toast from "react-hot-toast";
import ModalProducto from "../components/modalProducto";
import { Pencil, Trash2, StickyNote, Laptop, History } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Compras() {
    const [items, setItems] = useState<ItemCompra[]>([]);
    const [busqueda, setBusqueda] = useState("");
    const [resultados, SetResultados] = useState<Producto[]>([]);
    const [indiceSeleccionado, setIndiceSeleccionado] = useState(0);
    const [cargandoCodigo, setCargandoCodigo] = useState(false);
    const [proveedorId, setProveedorId] = useState<number | null>(null);
    const [proveedores, setProveedores] = useState<Proveedor[]>([]);
    const [modalOpen, setModalOpen] = useState(false);
    const [productoSeleccionado, setProductoSeleccionado] = useState<Producto | null>(null);
    const [precioModal, setPrecioModal] = useState(0);
    const [cantidadModal, setCantidadModal] = useState(1);
    const [pesoTotalModal, setPesoTotalModal] = useState<number | null>(null);
    const [otrosPrecios, setOtrosPrecios] = useState<PreciosProveedor[]>([]);
    const cargandoRef = useRef(false);
    const [guardandoCompra, setGuardandoCompra] = useState(false);
    const inputBusquedaRef = useRef<HTMLInputElement>(null);
    const [modoEdicion, setModoEdicion]= useState(false);
    const [folio, setFolio] = useState("");
    const [observaciones, setObservaciones] = useState("");
    const [mostrarObservaciones, setMostrarObservaciones] = useState(false);
    const navigate = useNavigate();

    const abrirModal = async (producto: Producto) => {
        if (!proveedorId) {
            toast.error("Debes seleccionar un proveedor");
            return;
        }
        setModoEdicion(false);
        setProductoSeleccionado(producto);
        setCantidadModal(1);
        setPesoTotalModal(null);
        console.log(producto)
        const { data, error } = await supabase
            .from("precios_producto")
            .select(`
                *, proveedores(nombre)    
            `)
            .eq("producto_id", producto.id)
            .order("created_at", { ascending: false });

        if (error) {
            toast.error("Error al cargar precios");
            return;
        }
        
        const preciosUnicos = Object.values(
            (data || []).reduce((acc, curr) =>{
                if (!acc[curr.proveedor_id]) {
                    acc[curr.proveedor_id] = curr;
                }
                return acc;
            }, {} as Record<number, PreciosProveedor>)
        ) as PreciosProveedor[];

        setOtrosPrecios(preciosUnicos);
        const precioProveedor = data
            ?.filter(p => Number(p.proveedor_id) === Number(proveedorId))
            ?.sort((a, b) => 
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];
        if (precioProveedor) {
            setPrecioModal(Number(precioProveedor.precio));
        } else {
            setPrecioModal(producto.precio ?? 0)
        }
        setModalOpen(true);
    };

    const actualizarItemPrecio = (id: number, precio: number) => {
        setItems(prev => 
            prev.map(item => 
                item.producto_id === id
                    ? { ...item, precio }
                    : item
            )
        );
    };

    const guardarPrecio = async (nuevoPrecio: number) => {
        if (!productoSeleccionado || !proveedorId) return;

        const precioActual = otrosPrecios.find(
            p => p.proveedor_id === proveedorId
        );

        if (precioActual && Number(precioActual.precio) === nuevoPrecio) {
            return;
        }

        try {

            const { error } = await supabase
                .from("precios_producto")
                .insert({
                    producto_id: productoSeleccionado.id,
                    proveedor_id: proveedorId,
                    precio: nuevoPrecio
                });
            if (error) throw error;
        } catch(err) {
            toast.error("Error al guardar precio")
            console.error(err);
        }
    };

    const agregarProducto = (producto: Producto) => {
        abrirModal(producto);
    }; 

    const buscarPorCodigo = async (codigo:string) => {
        if (cargandoRef.current) return;

        cargandoRef.current = true;
        setCargandoCodigo(true);
        
        try {
            const { data, error } = await supabase
                .from("productos")
                .select("*")
                .eq("codigo_barras", codigo)
                .maybeSingle();
            if (error) {
                toast.error("Error al buscar producto", { id: "not-found" });
                return;
            }

            if (!data) {
                toast.error("Producto no encontrado")
                return;
            }
            agregarProducto(data);
            setBusqueda("");
            SetResultados([]);
            setIndiceSeleccionado(0);
        } finally {
            cargandoRef.current = false;
            setCargandoCodigo(false);
        }
            

    }

    const confirmarAgregar = async (nuevoPrecio: number) => {
        if (!productoSeleccionado) return;

        await guardarPrecio(nuevoPrecio);

        const existe = items.find(i => i.producto_id === productoSeleccionado?.id);

        if (existe) {
            actualizarItemCantidad(
                productoSeleccionado.id,
                modoEdicion
                    ? cantidadModal
                    : existe.cantidad_compra + cantidadModal,
                pesoTotalModal
            );
            actualizarItemPrecio(productoSeleccionado.id, nuevoPrecio)
        } else {
            setItems(prev => [
                ...prev,
                {
                    producto_id: productoSeleccionado.id,
                    producto: productoSeleccionado,
                    nombre: productoSeleccionado.nombre,
                    codigo_barras: String(productoSeleccionado.codigo_barras),
                    cantidad_compra: cantidadModal,
                    peso_total: pesoTotalModal,
                    precio: nuevoPrecio
                }
            ]);
        }
        cerrarModal();
    }

    const actualizarItemCantidad = (id: number, cantidad: number, pesoTotal: number | null) => {
        setItems(prev => 
            prev.map(item =>
                item.producto_id === id
                    ? { ...item, cantidad_compra: cantidad, peso_total: pesoTotal }
                    : item
            )
        );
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
        setModalOpen(false);
        setTimeout(() => {
            inputBusquedaRef.current?.focus();
            inputBusquedaRef.current?.select();
        }, 0);
    }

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
        const timeout = setTimeout(async () => {
            if(busqueda.length < 2) {
                SetResultados([]);
                return;
            }
            const { data } = await supabase
            .from("productos")
            .select("*")
            .ilike("nombre", `%${busqueda}%`)
            .limit(5);
            SetResultados(data || []);

        }, 300);
        return () => clearTimeout(timeout);
    }, [busqueda]);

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

    return (
        <>
            <div className="md:hidden flex-1 flex items-center justify-center p-6">
                <div className="bg-white rounded-3xl shadow-md p-8 text-center max-w-sm">
                    <div className="mb-4">
                        <Laptop size={50}/>
                    </div>
                    <h2 className="text-xl font-bold text-gray-800 mb-3">
                        Módulo no disponible
                    </h2>
                    <p className="text-gray-500">
                        El registro de compras está diseñado para utilizarse en computadoras para una mejor experiencia.
                    </p>
                    <div className="flex justify-center mt-5">
                        <button
                            type="button"
                            onClick={() => navigate("/compras/historial")}
                            className="flex items-center gap-2 rounded-xl border border-gray-200 text-base bg-white px-6 py-4.5 font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer"
                        >
                            <History size={22}/>
                            Historial de compras
                        </button>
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
                            <button
                                type="button"
                                onClick={() => navigate("/compras/historial")}
                                className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer"
                            >
                                <History size={17}/>
                                Historial de compras
                            </button>
                        </div>
                        <div className="flex gap-4 items-end">
                            <div className="relative flex gap-2 flex-1">
                                <input
                                    ref={inputBusquedaRef}
                                    disabled={!proveedorId}
                                    autoFocus
                                    className={`flex-1 text-lg p-3 border rounded-xl outline-none
                                    ${!proveedorId ? "bg-gray-100 cursor-not-allowed" : "focus:ring-2 focus:ring-blue-500"}`}
                                    placeholder={`${!proveedorId ? "Primero debes seleccionar a un proveedor..." : "Escribe el código o busca tu producto..."}`}
                                    value={busqueda}
                                    onChange={(e) => {
                                        setBusqueda(e.target.value);
                                        setIndiceSeleccionado(0);
                                    }}
                                    onKeyDown={async (e) => {
                                        if (resultados.length > 0) {
                                            if (e.key === "ArrowDown") {
                                                e.preventDefault();
                                                setIndiceSeleccionado(prev => 
                                                    prev < resultados.length - 1 ? prev + 1 : prev
                                                );
                                                return;
                                            }
                                            if (e.key === "ArrowUp") {
                                                e.preventDefault();
                                                setIndiceSeleccionado(prev =>
                                                    prev > 0 ? prev - 1 : prev
                                                );
                                                return;
                                            }
                                            if (e.key === "Enter") {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                if (!proveedorId) {
                                                    toast.error("Debes seleccionar un proveedor");
                                                    return;
                                                }
                                                const seleccionado = resultados[indiceSeleccionado];
                                                if (seleccionado) {
                                                    agregarProducto(seleccionado);
                                                    setBusqueda("");
                                                    SetResultados([]);
                                                    setIndiceSeleccionado(0);
                                                }
                                                return;
                                            }
                                        }
                                        if (e.key === "Enter" && busqueda.trim() !== "" && !cargandoCodigo) {
                                            await buscarPorCodigo(busqueda.trim());
                                            setIndiceSeleccionado(0);
                                        }
                                    }}
                                />
                                
                                <button onClick={() => {
                                    if (!proveedorId) {
                                        toast.error("Debes seleccionar un proveedor");
                                        return;
                                    }
                                    if (busqueda.trim() !== "") {
                                        buscarPorCodigo(busqueda.trim());
                                    }
                                }}
                                className={`px-4 rounded-xl font-semibold transition ${
                                cargandoCodigo
                                        ? "bg-gray-400 cursor-not-allowed"
                                        : "bg-blue-600 hover:bg-blue-700 active:scale-95 text-white"
                                }`}
                                disabled={cargandoCodigo}
                                >
                                    Buscar
                                </button>
                                {resultados.length > 0 && (
                                <div className="absolute top-full left-0 w-full bg-white border rounded-xl shadow mt-1 z-50 max-h-60 overflow-y-auto">
                                    {resultados.map((p, index) => (
                                        <div 
                                            key={p.id}
                                            onClick={() => {
                                                agregarProducto(p);
                                                setBusqueda("");
                                                SetResultados([]);
                                                setIndiceSeleccionado(0);
                                            }}
                                            className={`p-3 cursor-pointer flex justify-between ${
                                                index === indiceSeleccionado
                                                    ? "bg-blue-500 text-white"
                                                    : "hover:bg-gray-100"
                                            }`}
                                        >
                                            <span>{p.nombre}</span>
                                        </div>
                                    ))}
                                </div>
                                )}
                            </div>
                            <div className="w-64">
                                <label className="text-xs text-gray-500 mb-1 block">
                                    Proveedor
                                </label>
                                <select 
                                    value={proveedorId ?? ""}
                                    onChange={(e) => {
                                        const nuevoProveedor = Number(e.target.value);

                                        if (items.length > 0) {
                                            const confirmar = confirm("Cambiar proveedor eliminará los productos actuales. ¿Continuar?")
                                            if (!confirmar) return;
                                            setItems([]);
                                        }
                                        setProveedorId(nuevoProveedor);
                                    }}
                                    className="w-full p-3 border rounded-xl bg-white focus:ring-2 focus:ring-blue-500 outline-none"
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
                                            className={`grid grid-cols-6 gap-2 items-center px-4 py-3 hover:bg-blue-50 transition ${
                                                i % 2 === 0 ? "bg-white" : "bg-blue-50/50"
                                            }`}
                                        >
                                            <span className="col-span-2 font-semibold text-slate-800">
                                                {item.nombre}
                                            </span>

                                            <span className="text-center font-medium text-slate-700">
                                                {item.cantidad_compra} {item.producto.unidad_compra}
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

                                                        if (!producto) return;
                                                        setModoEdicion(true);
                                                        setProductoSeleccionado(producto);
                                                        setPrecioModal(item.precio ?? 0);
                                                        setCantidadModal(item.cantidad_compra ?? 1);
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
                                ${
                                    guardandoCompra
                                        ? "bg-gray-400 cursor-not-allowed text-white"
                                        : "bg-green-600 hover:bg-green-700 text-white cursor-pointer"
                                }`}
                            >
                            {guardandoCompra ? "Registrando..." : "Registrar Compra"}
                        </button>
                    </div>
                </div>
                <ModalProducto
                    key={`${productoSeleccionado?.id}-${precioModal}-${modalOpen}`}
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
                />
            </div>
        </>
    );
}