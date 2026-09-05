import { useEffect, useState } from "react"
import { ClipboardList, Package, Truck, DollarSign, Trash2, Plus, FileCheck } from "lucide-react";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";
import type { PropuestaCompra } from "../types";
import ModalAgregarProductoListaCompra from "../components/modalAgregarProductoListaCompra";
import ModalConfirmarListaCompra from "../components/modalConfirmarListaCompra";

type ProductoListaCompra = PropuestaCompra & {
    cantidad: number;
};

type TipoLista = "general" | "proveedor";

type Proveedor = {
    id: number;
    nombre: string;
}

type ListaCompra = {productos: ProductoListaCompra[]};

export default function ListasCompras() {
    const [cargando, setCargando] = useState(true);
    const [modalProductos, setModalProductos] = useState(false);
    const [proveedorSeleccionado, setProveedorSeleccionado] = useState<number | null>(null);
    const [tipoLista, setTipoLista] = useState<TipoLista>("general");
    const [propuesta, setPropuesta] = useState<ProductoListaCompra[]>([]);
    const [modalConfirmarLista, setModalConfirmarLista] = useState(false);
    const [listas, setListas] = useState<Record<string, ListaCompra>>({
        general: {
            productos: [],
        },
    });
    const [proveedores, setProveedores] = useState<Proveedor[]>([]);
    

    const cargarPropuesta = async () => {
        setCargando(true);
        const { data, error } = await supabase.rpc(
            "obtener_propuesta_compra"
        );
        if (error) {
            console.error("Error al cargar la propuesta de compra:", error);
            toast.error("Error al cargar la propuesta de compra");
            setCargando(false);
            return;
        }
        const productosIniciales: ProductoListaCompra[] = (
            data ?? []
        ).map((producto: Omit<PropuestaCompra, "cantidad">) => ({
            ...producto,
            cantidad: Number(producto.cantidad_sugerida),
        }));
        setPropuesta(productosIniciales);
        setListas((actuales) => {
            if (actuales.general.productos.length) {
                return actuales;
            }
            return {
                ...actuales,
                general: {
                    productos: productosIniciales,
                },
            };
        });
        setCargando(false);
    };

    const cargarProveedores = async () => {
        const { data, error } = await supabase
            .from("proveedores")
            .select("id, nombre")
            .eq("activo", true)
            .order("nombre");

        if (error) {
            console.error("Error al cargar proveedores", error);
            toast.error("Error al cargar proveedores");
            return;
        }
        setProveedores(data ?? []);
    }

    const obtenerClaveLista = () => {
        if (tipoLista === "general") {
            return "general"
        }

        if (proveedorSeleccionado === null) {
            return null;
        }
        return `proveedor_${proveedorSeleccionado}`;
    };

    const productoListaActual = (() => {
        const clave = obtenerClaveLista();

        if (!clave) {
            return [];
        }
        return listas[clave]?.productos ?? [];
    })();

    const generarListaCompra = async () => {
        if (productoListaActual.length === 0) {
            toast.error("No hay productos en la lista");
            return;
        }
        if (tipoLista === "proveedor" && proveedorSeleccionado === null) {
            toast.error("Selecciona un proveedor");
            return;
        }

        const productos = productoListaActual.map((producto) => ({
            producto_id: producto.producto_id,
            nombre: producto.nombre,
            cantidad: producto.cantidad,
            unidad_compra: producto.unidad_compra ?? producto.unidad_stock,
            precio_unitario: producto.precio_ultimo,
        }));

        const { data, error } = await supabase.rpc(
            "generar_lista_compra",
            {
                p_tipo_lista: tipoLista,
                p_proveedor_id: proveedorSeleccionado,
                p_productos: productos,
            }
        );

        if (error) {
            console.error("Error al generar la lista:", error);
            toast.error("Error al generar la lista");
            return;
        }
        console.log("lista generado:", data);
        const clave = obtenerClaveLista();
        if (clave) {
            setListas((actuales) => ({
                ...actuales,
                [clave]: { productos: [] },
            }));
        }
        toast.success("Lista de compra generada");
        setModalConfirmarLista(false);
    }

    useEffect(() => {
        void cargarPropuesta();
    }, []);

    useEffect(() => {
        void cargarProveedores();
    }, []);


    const costoEstimado = productoListaActual.reduce((total, producto) => {
        return total + (
            producto.cantidad *
            (producto.precio_ultimo ?? 0)
        );
    }, 0);

    const productosVisibles = productoListaActual;

    const agregarProductoLista = (producto: PropuestaCompra, cantidad: number) => {
        const clave = obtenerClaveLista();

        if (!clave) {
            return;
        }

        setListas((actuales) => ({
            ...actuales,
            [clave]: {
                productos: [
                    ...(actuales[clave]?.productos ?? []),
                    {
                        ...producto,
                        cantidad_sugerida: cantidad,
                        cantidad,
                    },
                ],
            },
        }));
        toast.success("Producto agregado a la lista")
    };

    const eliminarProducto = (productoId: number) => {
        const clave = obtenerClaveLista();

        if (!clave) {
            return;
        }

        setListas((actuales) => ({
            ...actuales,
            [clave]: {
                productos: actuales[clave].productos.filter(
                    (producto) => 
                        producto.producto_id !== productoId
                ),
            },
        }));
    };

    const cambiarCantidad = (productoId: number, cantidad: number) => {
        const clave = obtenerClaveLista();

        if (!clave) {
            return;
        }

        setListas((actuales) => ({
            ...actuales,
            [clave]: {
                productos: actuales[clave].productos.map(
                    (producto) => 
                        producto.producto_id === productoId
                            ? {
                                ...producto,
                                cantidad: Number.isNaN(cantidad)
                                    ? 0
                                    : cantidad,
                            }
                            : producto
                ),
            },
        }));
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">
                    Listas de compra
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                    Productos que necesitan reabastecimiento
                </p>
            </div>
            <div className="inline-flex w-fit rounded-xl border border-gray-200 bg-gray-100 p-1">
                <button 
                    type="button"
                    onClick={() => setTipoLista("general")}
                    className={`rounded-lg px-4 py-2 text-sm font-medium transition cursor-pointer ${
                        tipoLista === "general"
                            ? "bg-white text-gray-900 shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                    }`}
                >
                    General
                </button>
                <button
                    type="button"
                    onClick={() => setTipoLista("proveedor")}
                    className={`rounded-lg px-4 py-2 text-sm font-medium transition cursor-pointer ${
                        tipoLista === "proveedor"
                            ? "bg-white text-gray-900 shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                    }`}
                >
                    Por proveedor
                </button>
            </div>
            {tipoLista === "proveedor" && (
                <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-gray-500">
                        Proveedor
                    </label>

                    <select
                        value={proveedorSeleccionado ?? ""}
                        disabled={cargando}
                        onChange={(e) => {
                            const valor = e.target.value;
                            if (valor === "") {
                                setProveedorSeleccionado(null);
                                return;
                            }
                            const proveedorId = Number(valor);
                            const clave = `proveedor_${proveedorId}`;

                            setProveedorSeleccionado(proveedorId);

                            setListas((actuales) => {
                                if (actuales[clave]) {
                                    return actuales;
                                }
                                const productosProveedor = propuesta.filter(
                                    (producto) => 
                                        producto.proveedor_id === proveedorId
                                );
                                return {
                                    ...actuales,
                                    [clave]: {
                                        productos: productosProveedor,
                                    },
                                };
                            });
                        }}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="">
                            Selecciona un proveedor
                        </option>

                        {proveedores.map((proveedor) => (
                            <option key={proveedor.id} value={proveedor.id}>
                                {proveedor.nombre}
                            </option>
                        ))}
                    </select>
                </div>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500">
                                Productos
                            </p>
                            <p className="mt-1 text-2xl font-bold text-gray-900">
                                {productosVisibles.length}
                            </p>
                        </div>
                        <div className="rounded-xl bg-gray-100 p-3">
                            <Package size={20} className="text-gray-600"/>
                        </div>
                    </div>
                </div>
                <div className="rounded-2xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500">
                                Proveedores
                            </p>
                            <p className="mt-1 text-2xl font-bold text-gray-900">
                                {proveedores.length}
                            </p>
                        </div>
                        <div className="rounded-xl bg-gray-100 p-3">
                            <Truck size={20} className="text-gray-600"/>
                        </div>
                    </div>
                </div>
                <div className="rounded-2xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500">
                                Productos sin proveedor
                            </p>
                            <p className="mt-1 text-2xl font-bold text-gray-900">
                                {
                                    productoListaActual.filter(
                                        (producto) => producto.proveedor_id === null
                                    ).length
                                }
                            </p>
                        </div>
                        <div className="rounded-xl bg-gray-100 p-3">
                            <ClipboardList size={20} className="text-gray-600"/>
                        </div>
                    </div>
                </div>
                <div className="rounded-2xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-gray-500">
                                Costo estimado
                            </p>
                            <p className="mt-1 text-2xl font-bold text-gray-900">
                                {costoEstimado.toLocaleString("es-MX", {
                                    style: "currency",
                                    currency: "MXN"
                                })}
                            </p>
                        </div>
                        <div className="rounded-xl bg-gray-100 p-3">
                            <DollarSign size={20} className="text-gray-600"/>
                        </div>
                    </div>
                </div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 flex-wrap sm:flex-row gap-2">
                    
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-gray-100 p-2">
                            <ClipboardList size={20} className="text-gray-600"/>
                        </div>
                        <div>
                            <h2 className="font-semibold text-gray-900">
                                {tipoLista === "general"
                                    ? "Propuesta general"
                                    : "Lista por proveedor"    
                                }
                            </h2>
                            <p className="text-sm text-gray-500">
                                {tipoLista === "general"
                                    ? "Personaliza los productos y cantidades de tu pedido"
                                    : "Selecciona un proveedor para preparar su pedido"
                                }
                            </p>
                        </div>
                    </div>  
                    <div className="flex items-center gap-2">       
                        <button
                            type="button"
                            disabled={
                                productoListaActual.length === 0 ||
                                (tipoLista === "proveedor" && proveedorSeleccionado === null)
                            }
                            onClick={() => setModalConfirmarLista(true)}
                            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <FileCheck size={18}/>
                            General lista
                        </button> 
                        <button
                            disabled={tipoLista === "proveedor" && proveedorSeleccionado === null}
                            type="button"
                            onClick={() => setModalProductos(true)}
                            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Plus size={18}/>
                            Agregar producto
                        </button>
                        
                    </div>  
                    </div>
        
                {cargando ? (
                    <div className="flex justify-center py-12">
                        <p className="text-sm text-gray-500">
                            Cargando...
                        </p>
                    </div>
                ) : productosVisibles.length === 0 ? (
                    <div className="py-12 text-center">
                        <Package
                            size={32}
                            className="mx-auto mb-3 text-gray-400"
                        />

                        <p className="font-medium text-gray-700">
                            {tipoLista === "proveedor" && proveedorSeleccionado === null
                                ? "Selecciona un proveedor"
                                : "No hay productos en esta lista"}
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                            {tipoLista === "proveedor" && proveedorSeleccionado === null
                                ? "Elige un proveedor para preparar su pedido"
                                : "Puedes agregar productos manualmente"}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="border-b border-gray-200 bg-gray-50">
                                <tr>
                                    <th className="px-5 py-3 text-left font-medium text-gray-500">
                                        Producto
                                    </th>
                                    <th className="px-5 py-3 text-right font-medium text-gray-500">
                                        Stock
                                    </th>
                                    <th className="px-5 py-3 text-right font-medium text-gray-500">
                                        Mínimo
                                    </th>
                                    <th className="px-5 py-3 text-right font-medium text-gray-500">
                                        Objetivo
                                    </th>
                                    <th className="px-5 py-3 text-center font-medium text-gray-500">
                                        Comprar
                                    </th>
                                    <th className="px-5 py-3 text-left font-medium text-gray-500">
                                        Proveedor
                                    </th>
                                    <th className="px-5 py-3 text-right font-medium text-gray-500">
                                        Precio
                                    </th>
                                    <th className="px-5 py-3 text-right font-medium text-gray-500">
                                        Acciones
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {productosVisibles.map((producto) => (
                                    <tr
                                        key={producto.producto_id}
                                        className="transition hover:bg-gray-50"
                                    >
                                        <td className="px-5 py-4">
                                            <p className="font-medium text-gray-900">
                                                {producto.nombre}
                                            </p>
                                            {producto.codigo_barras && (
                                                <p className="mt-0.5 text-xs text-gray-600">
                                                    {producto.codigo_barras}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-5 py-4 text-right text-gray-600">
                                            {Number(
                                                producto.stock_actual
                                            ).toLocaleString("es-MX")}{" "}{producto.unidad_stock}{producto.stock_actual !== 1 && producto.unidad_compra !== "kg" ? "s" : "" }
                                        </td>
                                        <td className="px-5 py-4 text-right text-gray-600">
                                            {Number(producto.stock_minimo).toLocaleString("es-MX")}
                                        </td>
                                        <td className="px-5 py-4 text-right text-gray-600">
                                            {Number(producto.stock_objetivo).toLocaleString("es-MX")}
                                        </td>
                                        <td className="px-5 py-4 text-right">
                                            <div className="flex items-center justify-center gap-2">
                                                <input 
                                                    className="w-24 rounded-lg border border-gray-200 px-3 py-2 text-center text-sm font-semibold outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                                                    type="number"
                                                    min="0"
                                                    step="any"
                                                    value={producto.cantidad}
                                                    onChange={(e) => {
                                                        const cantidad = Number(e.target.value);
                                                        cambiarCantidad(
                                                            producto.producto_id,
                                                            cantidad
                                                        )
                                                    }}
                                                />
                                                    
                                                 {" "}
                                                <span className="text-gray-500">
                                                    {producto.unidad_compra ?? producto.unidad_stock}{producto.cantidad !== 1 && producto.unidad_compra !== "kg" ? "s" : "" }
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-4">
                                            {producto.proveedor_nombre ? (
                                                <span className="font-medium text-gray-700">
                                                    {
                                                        producto.proveedor_nombre
                                                    }
                                                </span>
                                            ) : (
                                                <span className="text-gray-400">
                                                    Sin proveedor
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-5 py-4 text-right text-gray-600">
                                            {(producto.precio_ultimo ?? 0).toLocaleString("es-MX",
                                                {
                                                    style: "currency",
                                                    currency: "MXN",
                                                }
                                            )}
                                        </td>
                                        <td className="px-4 py-4 text-right">
                                            <button
                                                type="button"
                                                onClick={() => eliminarProducto(producto.producto_id)}
                                                className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
                                            >
                                                <Trash2 size={18}/>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
            <ModalAgregarProductoListaCompra 
                open={modalProductos}
                onClose={() => setModalProductos(false)}
                productosEnLista={productoListaActual}
                tipoLista={tipoLista}
                proveedorId={proveedorSeleccionado}
                onAgregar={agregarProductoLista}
            />
            <ModalConfirmarListaCompra 
                open={modalConfirmarLista}
                onClose={() => setModalConfirmarLista(false)}
                productos={productoListaActual}
                nombreLista={
                    tipoLista === "general"
                        ? "General"
                        : proveedores.find(
                            (proveedor) => 
                                proveedor.id === proveedorSeleccionado
                        )?.nombre ?? "Proveedor"
                }
                costoEstimado={costoEstimado}
                onConfirm={generarListaCompra}
            />
        </div>
    )
}