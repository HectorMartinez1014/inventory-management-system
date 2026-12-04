import { useEffect, useState, useCallback, useRef } from "react"
import { useLocation, useNavigate } from "react-router-dom";
import { ClipboardList, Package, Truck, DollarSign, Trash2, Plus, FileCheck, Search, X } from "lucide-react";
import toast from "react-hot-toast";
import { supabase } from "../lib/supabase";
import type { PropuestaCompra, HistorialListasCompras } from "../types";
import ModalAgregarProductoListaCompra from "../components/modalAgregarProductoListaCompra";
import ModalConfirmarListaCompra from "../components/modalConfirmarListaCompra";
import ModalDetalleListaCompra from "../components/modalDetalleListaCompra";
import { useNavigationGuard } from "../context/useNavigationGuard";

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
    const [tipoLista, setTipoLista] = useState<TipoLista>("proveedor");
    const [propuesta, setPropuesta] = useState<ProductoListaCompra[]>([]);
    const [modalConfirmarLista, setModalConfirmarLista] = useState(false);
    const [busqueda, setBusqueda] = useState("");
    const navigate = useNavigate();
    const [modalDetalleLista, setModalDetalleLista]= useState(false);
    const [listaGenerada, setListaGenerada] = useState<HistorialListasCompras | null>(null);
    const [listas, setListas] = useState<Record<string, ListaCompra>>({
        general: {
            productos: [],
        },
    });
    const [proveedores, setProveedores] = useState<Proveedor[]>([]);
    const location = useLocation();
    const [listaEditandoId, setListaEditandoId] = useState<number | null>(null);
    const listaEditadaProcesada = useRef<number | null>(null);
    const { hayCambiosSinGuardar, setHayCambiosSinGuardar, setGuardarCambios } = useNavigationGuard();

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

    const obtenerClaveLista = useCallback(() => {
        if (tipoLista === "general") {
            return "general"
        }

        if (proveedorSeleccionado === null) {
            return null;
        }
        return `proveedor_${proveedorSeleccionado}`;
    }, [tipoLista, proveedorSeleccionado]);

    const productoListaActual = (() => {
        const clave = obtenerClaveLista();

        if (!clave) {
            return [];
        }
        return listas[clave]?.productos ?? [];
    })();

    const abrirDetalleLista = async (listaId: number) => {
        const { data, error } = await supabase.rpc(
            "obtener_historial_listas_compra"
        );
        if (error) {
            console.error("Error al cargar la lista generada:", error);
            toast.error("La lista se guardó, pero no se pudo abrir el detalle");
            return;
        }
        const lista = (data ?? []).find(
            (item: HistorialListasCompras) => Number(item.id) === listaId
        );
        if (!lista) {
            toast.error("La lista se guardó, pero no se encontro el detalle");
            return;
        }
        setListaGenerada(lista);
        setModalDetalleLista(true);
    };

    const guardarCambiosLista = useCallback(async (): Promise<boolean> => {
        if (listaEditandoId === null) {
            return false;
        }
        if (productoListaActual.length === 0) {
            toast.error("No hay productos en la lista");
            return false;
        }
        if (tipoLista === "proveedor" && proveedorSeleccionado === null) {
            toast.error("Selecciona un proveedor");
            return false;
        }
        const productos = productoListaActual.map((producto) => ({
            producto_id: producto.producto_id,
            nombre: producto.nombre,
            cantidad: producto.cantidad,
            unidad_compra: producto.unidad_compra ?? producto.unidad_stock,
            precio_unitario: producto.precio_ultimo,
        }));

        const listaId = listaEditandoId;

        const { error } = await supabase.rpc(
            "actualizar_lista_compra",
            {
                p_lista_id: listaId,
                p_tipo_lista: tipoLista,
                p_proveedor_id: proveedorSeleccionado,
                p_productos: productos,
            }
        );
        if (error) {
            console.error("Error al actualizar lista:", error);
            toast.error("Error al actualizar la lista");
            return false;
        }
        const clave = obtenerClaveLista();

        if (clave) {
            setListas((actuales) => ({
                ...actuales,
                [clave]: {
                    productos: [],
                },
            }));
        }
        setHayCambiosSinGuardar(false);
        setListaEditandoId(null);
        setModalConfirmarLista(false);
        return true;
    }, [listaEditandoId, productoListaActual, tipoLista, proveedorSeleccionado, obtenerClaveLista, setHayCambiosSinGuardar,]);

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

        if (listaEditandoId !== null) {
            const listaId = listaEditandoId;

            const guardado = await guardarCambiosLista();

            if(!guardado) {
                return;
            }

            toast.success("Lista de compra actualizada");
            await abrirDetalleLista(listaId);
            return;
        }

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
        const listaId = Number(data);
        console.log("lista generado:", listaId);
        const clave = obtenerClaveLista();
        if (clave) {
            setListas((actuales) => ({
                ...actuales,
                [clave]: { productos: [] },
            }));
        }
        setModalConfirmarLista(false);
        toast.success("Lista de compra generada");
        await abrirDetalleLista(listaId);
    }

    type EstadoNavegacion = {
        listaId?: number;
    };

    const estadoNavegacion = location.state as EstadoNavegacion | null;

    useEffect(() => {
        void cargarPropuesta();
    }, []);

    useEffect(() => {
        void cargarProveedores();
    }, []);

    useEffect(() => {
        setGuardarCambios(guardarCambiosLista);

        return () => {
            setGuardarCambios(null);
        };
    }, [guardarCambiosLista, setGuardarCambios]);

    useEffect(() => {
        const manejarBeforeUnload = (event: BeforeUnloadEvent) => {
            if (!hayCambiosSinGuardar) {
                return;
            }
            event.preventDefault();
            event.returnValue = "";
        };

        window.addEventListener("beforeunload", manejarBeforeUnload);
        return () => {
            window.removeEventListener("beforeunload", manejarBeforeUnload);
        };
    }, [hayCambiosSinGuardar]);


    const costoEstimado = productoListaActual.reduce((total, producto) => {
        return total + (
            producto.cantidad *
            (producto.precio_ultimo ?? 0)
        );
    }, 0);

    const productosVisibles = productoListaActual.filter((producto) => {
        const termino = busqueda.toLowerCase().trim();

        if (!termino) {
            return true;
        }

        return (
            producto.nombre.toLowerCase().includes(termino) ||
            producto.codigo_barras?.toLowerCase().includes(termino)
        );
    });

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
        if (listaEditandoId !== null) {
            setHayCambiosSinGuardar(true);
        }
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
        if (listaEditandoId !== null) {
            setHayCambiosSinGuardar(true);
        }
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
        if (listaEditandoId !== null) {
            setHayCambiosSinGuardar(true);
        }
    };

    const cancelarEdicion = () => {
        const clave = obtenerClaveLista();
        if (clave) {
            setListas((actuales) => ({
                ...actuales,
                [clave]: {
                    productos: [],
                },
            }));
        }
        setHayCambiosSinGuardar(false);
        setListaEditandoId(null);
        setModalConfirmarLista(false);
        setBusqueda("");
        void cargarPropuesta();
        toast.success("Edición cancelada");
    }

    const cargarListaExistente = useCallback(async (listaId: number): Promise<boolean> => {
    
        const { data: listaData, error: errorLista } = await supabase.rpc(
            "obtener_lista_compra_para_editar",
            {
                p_lista_id: listaId,
            }
        );

        if (errorLista) {
            console.error("Error al cargar la lista:", errorLista);
            toast.error("No se pudo cargar la lista de compra");
            return false;
        }

        if (!listaData || listaData.length === 0) {
            toast.error("No se encontró la lista de compra");
            return false;
        }

        const lista = listaData[0];

        if (lista.estado !== "generada") {
            toast.error("Solo se pueden retomar listas generadas");
            return false;
        }

        const { data, error } = await supabase.rpc(
            "obtener_detalle_lista_compra",
            {
                p_lista_id: listaId,
            }
        );

        if (error) {
            console.log("Error al cargar los productos:", error);
            toast.error("No se pudieron cargar los productos de la lista");
            return false;
        }

        const detalles = data ?? [];

        if (detalles.length === 0) {
            toast.error("La lista no tiene productos")
            return false;
        }

        const productosLista: ProductoListaCompra[] = detalles.map(
            (detalle: {
                producto_id: number;
                nombre_producto: string;
                cantidad: number;
                unidad_compra: string | null;
                precio_unitario: number | string | null;
            }) => {
                const productoBase = propuesta.find(
                    (producto) =>
                        producto.producto_id === detalle.producto_id
                );
                return {
                    ...(productoBase ?? {
                        producto_id: detalle.producto_id,
                        nombre: detalle.nombre_producto,
                        codigo_barras: null,
                        stock_actual: 0,
                        unidad_stock: detalle.unidad_compra ?? "",
                        stock_minimo: 0,
                        stock_objetivo: 0,
                        cantidad_sugerida: Number(detalle.cantidad),
                        proveedor_id: lista.proveedor_id,
                        proveedor_nombre:
                            proveedores.find(
                                (proveedor) =>
                                    proveedor.id === lista.proveedor_id
                            )?.nombre ?? null,
                            precio_ultimo: Number(
                                detalle.precio_unitario ?? 0
                            ),
                            unidad_compra: detalle.unidad_compra,
                    }),
                    nombre: detalle.nombre_producto,
                    cantidad_sugerida: Number(detalle.cantidad),
                    cantidad: Number(detalle.cantidad),
                    precio_ultimo: Number(
                        detalle.precio_unitario ??
                        productoBase?.precio_ultimo ??
                        0
                    ),
                    unidad_compra:
                        detalle.unidad_compra ??
                        productoBase?.unidad_compra ??
                        productoBase?.unidad_stock,
                };
            }
        );
        const tipoLista: TipoLista =
            lista.tipo_lista === "general"
                ? "general"
                : "proveedor";

        setTipoLista(tipoLista);
        setProveedorSeleccionado(
            tipoLista === "proveedor"
                ? lista.proveedor_id
                : null
        );

        const clave =
            tipoLista === "general"
                ? "general"
                : `proveedor_${lista.proveedor_id}`;

        setListas((actuales) => ({
            ...actuales,
            [clave]: {
                productos: productosLista,
            },
        }));

        setListaEditandoId(listaId);
        setHayCambiosSinGuardar(false);
        setBusqueda("");

        navigate(location.pathname, {
            replace: true,
            state: null,
        });

        toast.success(`Lista #${listaId} cargada para editar`);
        return true;
    }, [propuesta, proveedores, navigate, location.pathname, setHayCambiosSinGuardar])

    useEffect(() => {
        const listaId = estadoNavegacion?.listaId;

        if (!listaId || propuesta.length === 0) {
            return;
        }

        if (listaEditadaProcesada.current === listaId) {
            return;
        }

        listaEditadaProcesada.current = listaId;

        void cargarListaExistente(listaId);
    }, [
        estadoNavegacion?.listaId,
        propuesta.length,
        cargarListaExistente,
    ]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                        Listas de compra
                    </h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Prepara y genera pedidos de reabastecimiento
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => navigate(`/listas-compra/historial-listas-compra`)}
                    className="mr-15 cursor-pointer inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 sm:w-auto"
                >
                    <ClipboardList size={18}/>
                    Historial
                </button>
            </div>
            <div className="flex w-full rounded-xl border border-gray-200 bg-gray-100 p-1 sm:w-fit">
                <button 
                    type="button"
                    disabled={listaEditandoId !== null}
                    onClick={() => setTipoLista("general")}
                    className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium transition cursor-pointer sm:flex-none ${
                        tipoLista === "general"
                            ? "bg-white text-blue-700 shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                    } ${
                        listaEditandoId !== null
                            ? "cursor-not-allowed opacity-50"
                            : ""
                    }`}
                >
                    General
                </button>
                <button
                    type="button"
                    disabled={listaEditandoId !== null}
                    onClick={() => setTipoLista("proveedor")}
                    className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium transition cursor-pointer sm:flex-none ${
                        tipoLista === "proveedor"
                            ? "bg-white text-blue-700 shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                    } ${
                        listaEditandoId !== null
                            ? "cursor-not-allowed opacity-50"
                            : ""
                    }`}
                >
                    Por proveedor
                </button>
                
            </div>
            {listaEditandoId !== null && (
                <div className="flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                        <div className="mt-0.5 rounded-lg bg-blue-100 p-2">
                            <FileCheck size={18} className="text-blue-700"/>
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-blue-900">
                                Editando lista #{listaEditandoId}
                            </p>
                            <p className="mt-0.5 text-xs text-blue-700">
                                Puedes modificar productos y cantidades.
                                El tipo de lista y proveedor no se puede cambiar mientras estes en modo edición.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={cancelarEdicion}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-blue-50 sm:w-auto cursor-pointer"
                    >
                        <X size={17}/>
                        Cancelar edición
                    </button>
                </div>
            )}
            {tipoLista === "proveedor" && (
                <div className="rounded-2xl border border-gray-200 bg-white p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <div className="min-w-0 sm:w-64">
                            <label className="text-xs font-semibold text-gray-900">
                                Proveedor
                            </label>
                            <p className="text-xs text-gray-500">
                                Selecciona para preparar su pedido
                            </p>
                        </div>
                        <select
                            value={proveedorSeleccionado ?? ""}
                            disabled={cargando || listaEditandoId !== null}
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
                            className={`w-full flex-1 rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-medium text-gray-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 ${
                                listaEditandoId !== null
                                    ? "cursor-not-allowed bg-gray-100 text-gray-700"
                                    : "cursor-pointer bg-gray-50/50"
                            }`}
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
                        <div className="rounded-xl bg-blue-50 p-3">
                            <Package size={20} className="text-blue-600"/>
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
                        <div className="rounded-xl bg-amber-50 p-3">
                            <ClipboardList size={20} className="text-amber-600"/>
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
                        <div className="rounded-xl bg-emerald-50 p-3">
                            <DollarSign size={20} className="text-emerald-600"/>
                        </div>
                    </div>
                </div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
                <div className="flex flex-col gap-4 border-b border-gray-100 px-4 py-4 sm:px-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-blue-50 p-2">
                            <ClipboardList size={20} className="text-blue-600"/>
                        </div>
                        <div className="min-w-0">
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
                    
                    <div className="flex w-full flex-col sm:flex-row lg:w-auto gap-2">       
                        <button
                            type="button"
                            disabled={
                                productoListaActual.length === 0 ||
                                (tipoLista === "proveedor" && proveedorSeleccionado === null)
                            }
                            onClick={() => setModalConfirmarLista(true)}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                            <FileCheck size={18}/>
                            {listaEditandoId !== null
                                ? "Guardar cambios"
                                : "Generar lista"
                            }
                        </button> 
                        <button
                            disabled={tipoLista === "proveedor" && proveedorSeleccionado === null}
                            type="button"
                            onClick={() => setModalProductos(true)}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                            <Plus size={18}/>
                            Agregar producto
                        </button>
                        
                    </div>  
                    </div>
                    <div className="relative w-full lg:max-w-md">
                        <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                        <input 
                            type="text"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                            placeholder="Buscar por producto o código"
                            className="w-full rounded-xl border border-gray-200 bg-gray-50/50 py-2.5 pl-10 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10" 
                        
                        />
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
                    <>
                        <div className="hidden md:block overflow-x-auto">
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
                                                        onFocus={(e) => e.target.select()}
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
                        <div className="space-y-3 md:hidden">
                            {productosVisibles.map((producto) => (
                                <div key={producto.producto_id} className="rounded-xl border border-gray-200 bg-white p-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="font-semibold text-gray-900">
                                                {producto.nombre}
                                            </p>
                                            {producto.codigo_barras && (
                                                <p className="mt-0.5 text-xs text-gray-400">
                                                    {producto.codigo_barras}
                                                </p>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => eliminarProducto(producto.producto_id)}
                                            className="shrink-0 cursor-pointer rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                                        >
                                            <Trash2 size={18}/>
                                        </button>
                                    </div>
                                    <div className="mt-4 grid grid-cols-3 gap-2">
                                        <div className="rounded-lg bg-gray-50 px-2 py-2.5 text-center"> 
                                            <p className="text-[11px] font-medium text-gray-400">
                                                Stock
                                            </p>
                                            <p className="mt-0.5 text-sm font-semibold text-gray-800">
                                                {Number(
                                                    producto.stock_actual
                                                ).toLocaleString("es-MX")}{" "}
                                                {producto.unidad_stock}
                                                {producto.stock_actual !== 1 &&
                                                producto.unidad_compra !== "kg"
                                                    ? "s"
                                                    : ""}
                                            </p>
                                        </div>
                                        <div className="rounded-lg bg-gray-50 px-2 py-2.5 text-center">
                                            <p className="text-[11px] font-medium text-gray-400">
                                                Mínimo
                                            </p>
                                            <p className="mt-0.5 text-sm font-semibold text-gray-800">
                                                {Number(
                                                    producto.stock_minimo
                                                ).toLocaleString("es-MX")}
                                            </p>
                                        </div>
                                        <div className="rounded-lg bg-gray-50 px-2 py-2.5 text-center">
                                            <p className="text-[11px] font-medium text-gray-400">
                                                Objetivo
                                            </p>
                                            <p className="mt-0.5 text-sm font-semibold text-gray-800">
                                                {Number(
                                                    producto.stock_objetivo
                                                ).toLocaleString("es-MX")}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/50 p-3">
                                        <div className="flex items-center justify-between gap-3">
                                            <div>
                                                <p className="text-sm font-semibold text-gray-900">
                                                    Comprar
                                                </p>
                                                <p className="mt-0.5 text-xs text-gray-500">
                                                    Cantidad para el pedido
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    className="w-24 rounded-lg border border-blue-200 bg-white px-3 py-2 text-center text-sm font-semibold text-gray-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                                                    type="number"
                                                    min={0}
                                                    step="any"
                                                    value={producto.cantidad}
                                                    onChange={(e) => {
                                                        const cantidad = Number(e.target.value);
                                                        cambiarCantidad(
                                                            producto.producto_id,
                                                            cantidad
                                                        );
                                                    }}
                                                />
                                                <span>
                                                    {producto.unidad_compra ?? 
                                                        producto.unidad_stock}
                                                    {producto.cantidad !== 1 && 
                                                    producto.unidad_compra !== "kg"
                                                    ? "s"
                                                    : ""}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="mt-4 flex items-end justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                                                Proveedor
                                            </p>
                                            {producto.proveedor_nombre ? (
                                                <p className="mt-0.5 truncate text-sm font-medium text-gray-700">
                                                    {producto.proveedor_nombre}
                                                </p>
                                            ) : (
                                                <p className="mt-0.5 text-sm text-gray-400">
                                                    Sin proveedor
                                                </p>
                                            )}
                                        </div>
                                        <div className="shrink-0 text-right">
                                            <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
                                                Precio
                                            </p>
                                            <p className="mt-0.5 text-sm font-semibold text-gray-800">
                                                {(producto.precio_ultimo ?? 0).toLocaleString("es-MX", {
                                                    style: "currency",
                                                    currency: "MXN",
                                                })}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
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
                modoEdicion={listaEditandoId !== null}
            />
            <ModalDetalleListaCompra
                open={modalDetalleLista}
                lista={listaGenerada}
                onClose={() => {
                    setModalDetalleLista(false);
                    setListaGenerada(null);
                }}
                onEstadoActualizado={(_listaId, nuevoEstado) => {
                    setListaGenerada((actual) => 
                        actual
                            ? {
                                ...actual,
                                estado: nuevoEstado,
                            }
                            : actual
                    );
                }}
            />
        </div>
    )
}