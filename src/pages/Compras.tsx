import { supabase } from "../lib/supabase";
import type { ItemCompra, Producto, Proveedor, PreciosProveedor } from "../types"
import { useEffect, useState, useRef } from "react"
import toast, { Toaster } from "react-hot-toast";
import ModalProducto from "../components/modalProducto";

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
    const [otrosPrecios, setOtrosPrecios] = useState<PreciosProveedor[]>([]);
    const cargandoRef = useRef(false);

    const abrirModal = async (producto: Producto) => {
        if (!proveedorId) {
            toast.error("Debes seleccionar un proveedor");
            return;
        }
        setProductoSeleccionado(producto);
        setCantidadModal(1);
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

    const guardarPrecio = async () => {
        if (!productoSeleccionado || !proveedorId) return;

        const precioActual = otrosPrecios.find(
            p => p.proveedor_id === proveedorId
        );

        if (precioActual && Number(precioActual.precio) === precioModal) {
            return
        };

        try {

            const { error } = await supabase
                .from("precios_producto")
                .insert({
                    producto_id: productoSeleccionado.id,
                    proveedor_id: proveedorId,
                    precio: precioModal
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

    const confirmarAgregar = async () => {
        if (!productoSeleccionado) return;

        await guardarPrecio();

        const existe = items.find(i => i.producto_id === productoSeleccionado?.id);

        if (existe) {
            actualizarItemCantidad(
                productoSeleccionado.id,
                existe.cantidad + cantidadModal
            );
            actualizarItemPrecio(productoSeleccionado.id, precioModal)
        } else {
            setItems(prev => [
                ...prev,
                {
                    producto_id: productoSeleccionado.id,
                    nombre: productoSeleccionado.nombre,
                    codigo_barras: String(productoSeleccionado.codigo_barras),
                    cantidad: cantidadModal,
                    precio: precioModal
                }
            ]);
        }
        setModalOpen(false);
    }

    const actualizarItemCantidad = (id: number, cantidad: number) => {
        setItems(prev => 
            prev.map(item =>
                item.producto_id === id
                    ? { ...item, cantidad }
                    : item
            )
        );
    };

    const actualizarItem = (
        index: number,
        campo: "cantidad" | "precio",
        valor: number
    ) => {
        setItems(prev => 
            prev.map((item, i) => 
                i === index ? { ...item, [campo]: valor } : item
            )
        );
    };

    const eliminarItem = (index: number) => {
        setItems(items.filter((_, i) => i !== index));
    }

    const total = items.reduce(
        (acc, item) => acc + item.cantidad * (item.precio ?? 0),
        0
    );

    useEffect(() => {
        const obtenerProveedores = async () => {
            const { data, error } = await supabase
                .from("proveedores")
                .select("*");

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

    return (
        <div className="h-screen flex flex-col bg-gray-100 overflow-hidden">
            <div className="p-4 flex flex-col h-full gap-4 overflow-hidden pb-10">
                <div className="bg-white p-4 rounded-2xl shadow-md flex justify-between items-center gap-4">
                    <div className="relative flex gap-2 flex-1">
                        <input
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
                    <div className="w-56 flex flex-col">
                        <label className="text-xs text-gray-500 mb-1">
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
                <div className="flex-1 mt-4 bg-white rounded-2xl shadow-md flex flex-col min-h-0">
                    {items.length === 0 ? (
                        <p className="text-gray-400 text-center mt-10">
                        No hay productos
                        </p>
                    ) : (
                        <div className="flex flex-col h-full min-h-0">
                            <div className="grid grid-cols-6 gap-2 px-4 py-3 border-b bg-gray-50 text-sm font-semibold text-gray-600">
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
                                        className="grid grid-cols-6 gap-2 items-center px-4 py-3 border-b hover:bg-gray-50 transition"
                                    >
                                        <span className="col-span-2 font-medium">
                                            {item.nombre}
                                        </span>

                                        <input 
                                            type="number" 
                                            className="border rounded-lg p-2 text-center"
                                            value={item.cantidad ?? 0}
                                            onChange={(e) =>
                                                actualizarItem(i, "cantidad", Number(e.target.value))
                                            }
                                        />
                                        <input 
                                            type="number" 
                                            className="border rounded-lg p-2 text-center"
                                            value={item.precio ?? 0}
                                            onChange={(e) =>
                                                actualizarItem(i, "precio", Number(e.target.value))
                                            }
                                        />

                                        <span className="text-center font-semibold">
                                            ${(item.cantidad * (item.precio ?? 0)).toFixed(2)}
                                        </span>
                                        <button
                                            onClick={() => eliminarItem(i)}
                                            className="bg-red-100 w-8 h-8 flex items-center justify-center rounded-lg text-red-500 hover:bg-red-200 hover:text-red-700 transition cursor-pointer"
                                        >
                                            ✕
                                        </button>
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
                    <button className="bg-green-600 text-white px-6 py-2 rounded-xl font-semibold hover:bg-green-700 cursor-pointer">
                        Registrar Compra
                    </button>
                </div>
                <Toaster
                    position="top-center"
                    toastOptions={{
                        duration: 2000,
                        style: {
                            borderRadius: "12px",
                            background: "#333",
                            color: "#fff",
                        },
                    }}
                />
            </div>
            <ModalProducto
                key={`${productoSeleccionado?.id}-${precioModal}-${modalOpen}`}
                open={modalOpen}
                producto={productoSeleccionado}
                proveedorId={proveedorId}
                precio={precioModal}
                cantidad={cantidadModal}
                otrosPrecios={otrosPrecios}
                setPrecio={setPrecioModal}
                setCantidad={setCantidadModal}
                onClose={() => setModalOpen(false)}
                onConfirm={confirmarAgregar}
            />
        </div>
    );
}