    import { useEffect, useState, useRef } from "react"
    import { toPng } from "html-to-image"
    import { jsPDF } from "jspdf";
    import PlantillaListaCompra from "./PlantillaListaCompra"
    import { X, RefreshCw, Package, Download, Copy, Image, FileText, Check, ChevronDown, MessageCircle, Search, AlertTriangle } from "lucide-react"
    import toast from "react-hot-toast"
    import { supabase } from "../lib/supabase"
    import type { DetalleListaCompra, HistorialListasCompras } from "../types"

    type Props = {
        open: boolean;
        lista: HistorialListasCompras | null;
        onClose: () => void;
        onEstadoActualizado: (
            listaId: number,
            nuevoEstado: "completada" | "cancelada"
        ) => void;
    };

    export default function ModalDetalleListaCompra({ open, lista, onClose, onEstadoActualizado }:Props) {
        const [detalle, setDetalle] = useState<DetalleListaCompra[]>([]);
        const [cargando, setCargando] = useState(false);
        const plantillaRef = useRef<Record<number, HTMLDivElement | null>>({});
        const [menuExportar, setMenuExportar] = useState(false);
        const [busqueda, setBusqueda] = useState("");
        const [mostrarBusqueda, setMostrarBusqueda] = useState(false);
        const [confirmacionEstado, setConfirmacionEstado] = useState<"completada" | "cancelada" | null>(null);
        const [actualizandoEstado, setActualizandoEstado] = useState(false);

        useEffect(() => {
            if (!open || !lista) return;
            const cargarDetalle = async () => {
                setCargando(true);;
                const { data, error } = await supabase.rpc(
                    "obtener_detalle_lista_compra",
                    {
                        p_lista_id: lista.id,
                    }
                );
                if (error) {
                    console.error("Error al cargar detalle:", error);
                    toast.error("No se pudo cargar el detalle")
                    setDetalle([]);
                    setCargando(false);
                    return; 
                }
                setDetalle(data ?? []);
                setCargando(false);
            };
            void cargarDetalle();
        }, [open, lista]);

        useEffect(() => {
            if (open) {
                document.body.style.overflow = "hidden";
            } else {
                document.body.style.overflow = "";
            }

            return () => {
                document.body.style.overflow = "";
            };
        }, [open]);

        const actualizarEstado = async (nuevoEstado: "completada" | "cancelada") => {
            if (!lista) return;

            setActualizandoEstado(true);

            const { error } = await supabase.rpc(
                "actualizar_estado_lista_compra",
                {
                    p_lista_id: lista.id,
                    p_estado: nuevoEstado,
                }
            );

            if (error) {
                console.error("Error al actualizar estado:", error);
                toast.error("No se pudo actualizar el estado");
                setActualizandoEstado(false);
                return;
            }
            toast.success(
                nuevoEstado === "completada"
                    ? "Lista marcada como completada"
                    : "Lista cancelada"
            );
            setConfirmacionEstado(null);
            setActualizandoEstado(false);
            onEstadoActualizado(lista.id, nuevoEstado)

        }   

        const obtenerPartes = () => {
            const totalProductos = detalle.length;

            if (totalProductos === 0) {
                return [];
            }

            // Si todo cabe en una sola página
            if (totalProductos <= 18) {
                return [
                    {
                        productos: detalle,
                        tipoPagina: "unica" as const,
                    },
                ];
            }
            const capacidadPrimera = 12;
            const capacidadIntermedia = 25;
            const capacidadUltima = 18;

            const partes: {
                productos: DetalleListaCompra[];
                tipoPagina: "primera" | "intermedia" | "ultima";
            }[] = [];
            partes.push({
                productos: detalle.slice(0, capacidadPrimera),
                tipoPagina: "primera",
            });

            let inicio = capacidadPrimera;
            const restantes = totalProductos - capacidadPrimera;
            if (restantes <= capacidadUltima) {
                partes.push({
                    productos: detalle.slice(inicio),
                    tipoPagina: "ultima",
                });

                return partes;
            }
            const productosParaIntermedias = restantes - capacidadUltima;

            const cantidadIntermedias = Math.ceil(
                productosParaIntermedias / capacidadIntermedia
            );
            const cantidadPorIntermedia = Math.ceil(
                productosParaIntermedias / cantidadIntermedias
            );

            for (let i = 0; i < cantidadIntermedias; i++) {
                const fin = inicio + cantidadPorIntermedia;

                partes.push({
                    productos: detalle.slice(inicio, fin),
                    tipoPagina: "intermedia",
                });

                inicio = fin;
            }

            partes.push({
                productos: detalle.slice(inicio),
                tipoPagina: "ultima",
            });

            return partes;
        };

        const generarPDF = async () => {
            if (!lista || detalle.length === 0) {
                toast.error("No hay productos para generar el PDF");
                return;
            }

            try {
                const partes = obtenerPartes();

                const pdf = new jsPDF({
                    orientation: "portrait",
                    unit: "mm",
                    format: "a4",
                });

                const anchoPagina = 210;
                const altoPagina = 297;

                const margenHorizontal = 8;
                const margenVertical = 8;

                const anchoDisponible =
                    anchoPagina - margenHorizontal * 2;

                const altoDisponible =
                    altoPagina - margenVertical * 2;

                for (let i = 0; i < partes.length; i++) {
                    const elemento = plantillaRef.current[i];

                    if (!elemento) {
                        throw new Error(
                            `No se encontró la plantilla ${i + 1}`
                        );
                    }

                    const dataUrl = await toPng(elemento, {
                        pixelRatio: 2,
                        cacheBust: true,
                    });

                    if (i > 0) {
                        pdf.addPage();
                    }

                    const anchoOriginal = elemento.offsetWidth;
                    const altoOriginal = elemento.offsetHeight;

                    const proporcion =
                        altoOriginal / anchoOriginal;

                    let ancho = anchoDisponible;
                    let alto = ancho * proporcion;
                    if (alto > altoDisponible) {
                        alto = altoDisponible;
                        ancho = alto / proporcion;
                    }
                    const x =
                        (anchoPagina - ancho) / 2;
                    const y =
                        (altoPagina - alto) / 2;

                    pdf.addImage(
                        dataUrl,
                        "PNG",
                        x,
                        y,
                        ancho,
                        alto
                    );
                }

                pdf.save(`lista-compra-${lista.id}.pdf`);

                if (partes.length === 1) {
                    toast.success("PDF generado correctamente");
                } else {
                    toast.success(
                        `PDF generado con ${partes.length} páginas`
                    );
                }
            } catch (error) {
                console.error(
                    "Error al generar el PDF:",
                    error
                );

                toast.error("No se pudo generar el PDF");
            }
        };

        const generarImagen = async () => {
            if (!lista || detalle.length === 0) {
                toast.error("No hay productos para generar la lista");
                return;
            }

            try {
                const partes = obtenerPartes();

                for (let i = 0; i < partes.length; i++) {
                    const elemento = plantillaRef.current[i];
                    if (!elemento) {
                        throw new Error(`No se encontro la plantilla ${i + 1}`);
                    }
                    const dataUrl = await toPng(elemento, {
                        pixelRatio: 2,
                        cacheBust: true,
                    });

                    const enlace = document.createElement("a");

                    const nombreArchivo =
                        partes.length === 1
                            ? `lista-compra-${lista.id}.png`
                            : `lista-compra-${lista.id}-parte-${i + 1}.png`;
                    enlace.download = nombreArchivo;
                    enlace.href = dataUrl;
                    enlace.click();

                    await new Promise((resolve) => 
                        setTimeout(resolve, 300)
                    );
                }

                if (partes.length === 1) {
                    toast.success("Imagen generada correctamente");
                } else {
                    toast.success(`Se generaron ${partes.length} imágenes`);
                }

            } catch (error) {
                console.error("Error al generar la imagen:", error);
                toast.error("No se pudo generar imagen");
            }
        }

        const compartirWhatsApp = () => {
            if (!lista || detalle.length === 0) {
                toast.error("No hay productos para compartir");
                return;
            }

            const fecha = new Date(
                lista.fecha_generacion
            ).toLocaleDateString("es-MX", {
                day: "2-digit",
                month: "long",
                year: "numeric",
            });

            const texto = [
                "*LISTA DE COMPRA*",
                "",
                `Proveedor: ${lista.proveedor_nombre || "Lista general"}`,
                `Fecha: ${fecha}`,
                "",
                ...detalle.map(
                    (producto) =>
                        `• ${producto.nombre_producto} — ${Number(
                            producto.cantidad
                        ).toLocaleString("es-MX")} ${producto.unidad_compra}${producto.cantidad !== 1 && producto.unidad_compra !== "kg" ? "s" : "" }`
                ),
                "",
            ].join("\n");

            const url = `https://wa.me/?text=${encodeURIComponent(texto)}`;

            window.open(url, "_blank");
        };

        const copiarLista = async () => {
            if (!lista || detalle.length === 0) {
                toast.error("No hay productos para copiar");
                return;
            };


            const fecha = new Date(
                    lista.fecha_generacion
                ).toLocaleDateString("es-MX", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                });

                const texto = [
                    "LISTA DE COMPRA",
                    `Proveedor: ${lista.proveedor_nombre}`,
                    `Fecha: ${fecha}`,
                    "",
                    ...detalle.map(
                        (producto) =>
                            `${producto.nombre_producto} — ${Number(
                                producto.cantidad
                            ).toLocaleString("es-MX")} ${producto.unidad_compra}${producto.cantidad !== 1 && producto.unidad_compra !== "kg" ? "s" : "" }`
                    ),
                ].join("\n");

                try {
                    // Método moderno
                    if (navigator.clipboard?.writeText) {
                        await navigator.clipboard.writeText(texto);
                        toast.success("Lista copiada al portapapeles");
                        return;
                    }

                    // Fallback para navegadores con restricciones
                    const textarea = document.createElement("textarea");

                    textarea.value = texto;
                    textarea.style.position = "fixed";
                    textarea.style.left = "-9999px";
                    textarea.style.top = "0";
                    textarea.style.opacity = "0";

                    document.body.appendChild(textarea);

                    textarea.focus();
                    textarea.select();
                    textarea.setSelectionRange(0, texto.length);

                    const copiado = document.execCommand("copy");

                    document.body.removeChild(textarea);

                    if (!copiado) {
                        throw new Error("No se pudo copiar el texto");
                    }

                    toast.success("Lista copiada al portapapeles");
                } catch (error) {
                    console.error("Error al copiar la lista:", error);
                    toast.error("No se pudo copiar la lista");
                }
            };

        if (!open || !lista) return null;

        const formatearMoneda = (valor: number | null) => {
            return Number(valor ?? 0).toLocaleString("es-MX", {
                style: "currency",
                currency: "MXN",
            });
        };

        const formatearFecha = (fecha: string) => {
            return new Date(fecha).toLocaleString("es-MX", {
                dateStyle: "medium",
                timeStyle: "short",
            });
        };

        const total = detalle.reduce(
            (acumulado, producto) => 
                acumulado + Number(producto.importe ?? 0),
            0
        );

        const productosFiltrados = detalle.filter((producto) => 
            producto.nombre_producto
                .toLocaleLowerCase()
                .includes(busqueda.trim().toLowerCase())
        );

        const partes = obtenerPartes();

        return (
            <>
            <div className="fixed left-0 top-0 z-50 flex h-dvh w-screen items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
            
                <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:max-h-[90vh] sm:rounded-2xl">
                    <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-4 py-4 sm:px-6 sm:py-5">
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-lg font-semibold tracking-tight text-gray-900 sm:text-xl">
                                    Lista #{lista.id}
                                </h2>
                                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                                    {lista.estado}
                                </span>
                            </div>
                            <div className="mt-2 space-y-1.5 text-sm text-gray-500">
                                <p className="wrap-break-word">
                                    <span className="font-medium text-gray-700">
                                        Proveedor:
                                    </span>{" "}    
                                    {lista.proveedor_nombre}
                                </p>
                                <p>
                                    <span className="font-medium text-gray-700">
                                        Generada:
                                    </span>{" "}
                                    {formatearFecha(lista.fecha_generacion)}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="shrink-0 rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 cursor-pointer"
                        >
                            <X size={20}/>
                        </button>
                    </div>
                    <div className="border-b border-gray-100 px-4 py-3 sm:px-6">
                        <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                                <p className="text-sm font-semibold text-gray-900">
                                    Productos
                                </p>

                                <p className="text-xs text-gray-500">
                                    {busqueda.trim()
                                        ? `${productosFiltrados.length} de ${detalle.length} productos`
                                        : `${detalle.length} productos`}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setMostrarBusqueda((actual) => !actual);

                                    if (mostrarBusqueda) {
                                        setBusqueda("");
                                    }
                                }}
                                className="cursor-pointer inline-flex shrink-0 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                            >
                                <Search size={17} />

                                <span className="hidden sm:inline">
                                    Buscar
                                </span>
                            </button>
                        </div>

                        {mostrarBusqueda && (
                            <div className="relative mt-3">
                                <Search
                                    size={17}
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />

                                <input
                                    type="text"
                                    value={busqueda}
                                    onChange={(e) => setBusqueda(e.target.value)}
                                    autoFocus
                                    placeholder="Buscar producto..."
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50/50 py-2.5 pl-10 pr-10 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
                                />

                                {busqueda && (
                                    <button
                                        type="button"
                                        onClick={() => setBusqueda("")}
                                        className="cursor-pointer absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                                        aria-label="Limpiar búsqueda"
                                    >
                                        <X size={16} />
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                    <div className="min-h-0 flex-1 overflow-auto">
                        {cargando ? (
                        <div className="flex min-h-75 items-center justify-center">
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                                <RefreshCw size={20} className="animate-spin"/>
                                Cargando productos...
                            </div>
                        </div>
                        ) : detalle.length === 0 ? (
                            <div className="flex min-h-75 flex-col items-center justify-center">
                                <Package size={40} className="text-gray-300"/>
                                <p className="mt-3 text-sm text-gray-500">
                                    Esta lista no tiene productos.
                                </p>
                            </div>
                        ) : productosFiltrados.length === 0 ? (
                            <div className="flex min-h-55 flex-col items-center justify-center px-4 text-center">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-100">
                                    <Search size={22} className="text-gray-400" />
                                </div>

                                <p className="mt-3 text-sm font-semibold text-gray-900">
                                    No se encontraron productos
                                </p>

                                <p className="mt-1 text-sm text-gray-500">
                                    No hay productos que coincidan con "{busqueda}".
                                </p>

                                <button
                                    type="button"
                                    onClick={() => setBusqueda("")}
                                    className="cursor-pointer mt-4 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                >
                                    Limpiar búsqueda
                                </button>
                            </div>
                        )
                        
                        : (
                            <>
                            <div className="hidden overflow-x-auto sm:block">
                                <table className="w-full text-left">
                                    <thead className="sticky top-0 border-b border-gray-200 bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Producto
                                            </th>
                                            <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Cantidad
                                            </th>
                                            <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Unidad
                                            </th>
                                            <th className="px-6 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Precio
                                            </th>
                                            <th className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Importe
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {productosFiltrados.map((producto) => (
                                            <tr
                                                key={producto.id}
                                                className="hover:bg-gray-50"
                                            >
                                                <td className="px-6 py-4">
                                                    <span className="text-sm font-medium text-gray-900">
                                                        {producto.nombre_producto}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-sm text-gray-700">
                                                    {Number(producto.cantidad).toLocaleString(
                                                        "es-MX"
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-sm text-gray-600">
                                                    {producto.unidad_compra}
                                                </td>
                                                <td className="px-6 py-4 text-sm text-gray-700">
                                                    {producto.precio_unitario === null
                                                        ? "Sin precio"
                                                        : formatearMoneda(
                                                            producto.precio_unitario
                                                        )}
                                                </td>
                                                <td className="px-6 py-4 text-right text-sm font-medium text-gray-900">
                                                    {formatearMoneda(producto.importe)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="divide-y divide-gray-100 sm:hidden">
                                {productosFiltrados.map((producto) => (
                                    <div key={producto.id} className="px-4 p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="wrap-break-word text-sm font-semibold text-gray-900">
                                                    {producto.nombre_producto}
                                                </p>
                                                <p className="mt-1 text-xs text-gray-500">
                                                    {Number(producto.cantidad).toLocaleString("es-MX")}{" "}{producto.unidad_compra}{producto.cantidad !== 1 && producto.unidad_compra !== "kg" ? "s" : ""}
                                                </p>
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <p className="text-sm font-semibold text-gray-900">
                                                    {formatearMoneda(producto.importe)}
                                                </p>
                                                <p className="mt-1 text-xs text-gary-500">
                                                    {producto.precio_unitario === null
                                                        ? "Sin precio"
                                                        : `${formatearMoneda(producto.precio_unitario)} / unidad`
                                                    }
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            </>
                        )}
                    </div>
                    <div className="border-t border-gray-200 bg-white px-4 py-4 sm:px-6">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                                <div className="rounded-xl bg-gray-50 px-4 py-3 text-left sm:bg-transparent sm:px-0 sm:py-0 sm:text-right">
                                    <p className="text-xs text-gray-500">
                                        Total estimado
                                    </p>
                                    <p className="text-xl font-bold text-gray-900">
                                        {formatearMoneda(total)}
                                    </p>
                                </div>
                                <div className="hidden h-8 w-px bg-gray-200 sm:block"/>
                                <div className="flex flex-col gap-2 sm:flex-row">
                                    {lista.estado === "generada" && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() => void setConfirmacionEstado("cancelada")}
                                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 cursor-pointer sm:w-auto"
                                            >
                                                Cancelar lista
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => void setConfirmacionEstado("completada")}
                                                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-700 sm:w-auto cursor-pointer"
                                            >
                                                <Check size={17}/>
                                                Marcar como completada
                                            </button>
                                        </>
                                    )}
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="inline-flex w-full items-center justify-center rounded-xl border border-gray-200 bg-black px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 sm:w-auto cursor-pointer"
                                    >
                                        Cerrar
                                    </button>

                                    <div className="relative">
                                        <button
                                            type="button"
                                            onClick={() => setMenuExportar((actual) => !actual)}
                                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 cursor-pointer sm:w-auto"
                                        >
                                            <Download size={17} />
                                            Exportar
                                            <ChevronDown size={16} className={`transition-transform ${menuExportar ? "rotate-180" : ""}`}/>
                                        </button>
                                        {menuExportar && (
                                            <div className="absolute right-0 bottom-full z-20 mb-2 w-[calc(100vw-2rem)] max-w-80 overflow-hidden rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg sm:w-80">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setMenuExportar(false);
                                                        compartirWhatsApp();
                                                    }}
                                                    className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-gray-50 cursor-pointer"
                                                >
                                                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                                                        <MessageCircle size={16} />
                                                    </div>

                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900">
                                                            Compartir por WhatsApp
                                                        </p>
                                                        <p className="text-xs text-gray-500">
                                                            Enviar la lista a un contacto
                                                        </p>
                                                    </div>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setMenuExportar(false);
                                                        void copiarLista();
                                                    }}
                                                    className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-gray-50 cursor-pointer"
                                                >
                                                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
                                                        <Copy size={16}/>
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900">
                                                            Copiar lista
                                                        </p>
                                                        <p className="text-xs text-gray-500">
                                                            Copiar el contenido en el portapapeles
                                                        </p>
                                                    </div>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setMenuExportar(false);
                                                        void generarImagen();
                                                    }}
                                                    className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-gray-50 cursor-pointer"
                                                >
                                                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                                        <Image size={16}/>
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900">
                                                            Descargar imagen
                                                        </p>
                                                        <p className="text-xs text-gray-500">
                                                            Descargar la lista como PNG
                                                        </p>
                                                    </div>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setMenuExportar(false);
                                                        void generarPDF();
                                                    }}
                                                    className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition hover:bg-gray-50 cursor-pointer"
                                                >
                                                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                                                        <FileText size={16}/>
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900">
                                                            Descargar PDF
                                                        </p>
                                                        <p className="text-xs text-gray-500">
                                                            Descargar la lista en formato PDF
                                                        </p>
                                                    </div>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div className="fixed -left-[99999px] top-0">
                {partes.map((parte, indice) => (
                    <PlantillaListaCompra
                        key={indice}
                        ref={(elemento) => {
                            plantillaRef.current[indice] = elemento;
                        }}
                        lista={lista}
                        detalles={parte.productos}
                        parte={indice + 1}
                        totalPartes={partes.length}
                        tipoPagina={partes.length === 1 ? "unica" : parte.tipoPagina}
                    />
                ))}
            </div>
            {confirmacionEstado && (
                <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
                        <div className="p-5 sm:p-6">
                            <div className={`flex h-12 w-12 items-center justify-center rounded-full ${
                                confirmacionEstado === "cancelada"
                                    ? "bg-red-50 text-red-600"
                                    : "bg-emerald-50 text-emerald-600"
                            }`}>
                                {confirmacionEstado === "cancelada" ? (
                                    <AlertTriangle size={24}/>
                                ) : (
                                    <Check size={24}/>
                                )}
                            </div>
                            
                            <h3 className="mt-4 text-lg font-semibold text-gray-900">
                                {confirmacionEstado === "cancelada"
                                    ? "¿Cancelar lista de compra?"
                                    : "Completar lista de compra?"
                                }
                            </h3>
                            <p className="mt-2 text-sm leading-6 text-gray-500">
                                {confirmacionEstado === "cancelada"
                                    ? "La lista quedará marcada como cancelada. Esta acción cambiará el estado de la lista."
                                    : "La lista quedará marcada como completada. Confirma que ya terminaste de procesar esta lista."
                                }
                            </p>
                        </div>
                        <div className="flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50/70 p-4 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                disabled={actualizandoEstado}
                                onClick={() => setConfirmacionEstado(null)}
                                className="inline-flex h-10 items-center justify-center rounded-lg border border-gray-200 bg-white px-4 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                            >
                                Volver
                            </button>
                            <button
                                type="button"
                                disabled={actualizandoEstado}
                                onClick={() => {
                                    void actualizarEstado(confirmacionEstado);
                                }}
                                className={`cursor-pointer inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                    confirmacionEstado === "cancelada"
                                        ? "bg-red-600 hover:bg-red-700"
                                        : "bg-emerald-600 hover:bg-emerald-700"
                                }`}
                            >
                                {actualizandoEstado ? (
                                    <>
                                        <RefreshCw size={16} className="animate-spin"/>
                                        Actualizando...
                                    </>
                                ) : confirmacionEstado === "cancelada" ? (
                                    <>
                                        <AlertTriangle size={16}/>
                                        Sí, cancelar la lista
                                    </>
                                ) : (
                                    <>
                                        <Check/>
                                        Sí, completar la lista
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            </>
        )
    }