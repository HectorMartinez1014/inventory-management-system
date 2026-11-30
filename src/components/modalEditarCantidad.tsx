import { useState, useEffect } from "react";
import { X, Loader2, Package } from "lucide-react";
import type { ListaDetalle } from "../types";
import { ControlCantidad } from "./ControlCantidad";

type ItemLista = ListaDetalle["detalle_lista"][number];

type Props = {
    open: boolean;
    item: ItemLista | null;
    onClose: () => void;
    onSave: (cantidad: number) => Promise<void>;
};

export default function ModalEditarCantidad({ open, item, onClose, onSave, }: Props) {
    const [cantidadCompra, setCantidadCompra] = useState(0);
    const [cantidadExtra, setCantidadExtra] = useState(0);
    const [loading, setLoading] = useState(false);

    const producto = item?.producto ?? null;

    const tienePresentacionCompra =
        !!producto?.unidad_compra &&
        !!producto.factor_compra &&
        producto.factor_compra > 1;

    const factor = producto?.factor_compra ?? 1;

    const actualizarCantidadExtra = (nuevoValor: number | ((actual: number) => number)) => {
        const valor = typeof nuevoValor === "function"
            ? nuevoValor(cantidadExtra)
            : nuevoValor;

        const cantidadTotalExtra = Math.max(0, valor);

        const paquetesAdicionales = Math.floor(
            cantidadTotalExtra / factor
        );

        const piezasRestantes = cantidadTotalExtra % factor;

        setCantidadCompra((actual) => actual + paquetesAdicionales);
        setCantidadExtra(piezasRestantes);
    };

    useEffect(() => {
        if (!open || !item) return;
        if (tienePresentacionCompra) {
            setCantidadCompra(Math.floor(item.cantidad / factor));
            setCantidadExtra(item.cantidad % factor);
        } else {
            setCantidadCompra(0);
            setCantidadExtra(item.cantidad);
        }
    }, [open, item, factor, tienePresentacionCompra]);

    const cantidad = tienePresentacionCompra
        ? cantidadCompra * factor + cantidadExtra
        : cantidadExtra;

    const guardar = async () => {
        if (!item || cantidad <= 0 || loading) return;
        setLoading(true);
        try {
            await onSave(cantidad);
            onClose();
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    }

    if (!open || !item || !producto) return null;

    return (
        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-3 sm:p-4" onClick={onClose}>
            <div className="bg-white rounded-3xl w-full max-w-xl max-h-[90vh] overflow-hidden shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="border-b p-4 sm:p-5">
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-bold">
                            Editar Cantidad
                        </h2>
                        <button onClick={onClose} className="text-gray-500 hover:text-gray-700 cursor-pointer">
                            <X size={28} />
                        </button>
                    </div>
                </div>
                <div className="p-4 sm:p-5 space-y-4 overflow-y-auto max-h-[75vh]">
                    <div className="bg-blue-50 rounded-2xl p-5">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h3 className="text-xl font-bold">
                                    {producto.nombre}
                                </h3>
                                <p className="text-sm text-gray-500">
                                    {producto.codigo_barras}
                                </p>
                            </div>
                            <Package size={32} className="text-blue-400 shrink-0"/>
                        </div>
                        {tienePresentacionCompra && (
                            <p className="text-sm text-gray-600 mt-3">
                                1 {producto.unidad_compra} = {factor} {" "} {producto.unidad_stock}{factor !== 1 && "s"}
                            </p>
                        )}
                        <div className="border-t border-blue-100 my-4"/>
                        <div>
                            <p className="text-xs uppercase text-blue-500 font-medium">
                                Cantidad actual
                            </p>
                            <p className="text-lg font-bold text-blue-700 mt-1">
                                {tienePresentacionCompra
                                    ? cantidadCompra > 0
                                        ? `${cantidadCompra} ${producto.unidad_compra
                                        }${cantidadCompra !== 1 ? "s" : ""
                                        }${cantidadExtra > 0
                                            ? ` + ${cantidadExtra} ${producto.unidad_stock
                                            }${cantidadExtra !== 1
                                                ? "s"
                                                : ""
                                            }`
                                            : ""
                                        }`
                                        : `${cantidadExtra} ${producto.unidad_stock
                                        }${cantidadExtra !== 1 ? "s" : ""
                                        }`
                                    : `${cantidadExtra} ${producto.unidad_stock
                                    }${cantidadExtra !== 1 ? "s" : ""
                                    }`}
                            </p>
                            {tienePresentacionCompra && (
                                <p className="text-xs text-gray-500 mt-1">
                                    ({cantidad} {producto.unidad_stock}{cantidad !== 1 ? "s" : ""})
                                </p>
                            )}
                        </div>
                    </div>
                    {tienePresentacionCompra ? (
                        <div className="grid grid-cols-2 gap-3">
                            <div className="min-w-0">
                            <ControlCantidad
                                titulo={`${producto.unidad_compra}s`}
                                valor={cantidadCompra}
                                setValor={setCantidadCompra}
                                min={0}
                            />
                            </div>
                            <div className="min-w-0">
                            <ControlCantidad
                                titulo={`${producto.unidad_stock}s adicionales`}
                                valor={cantidadExtra}
                                setValor={actualizarCantidadExtra}
                                min={0}
                            />
                            </div>
                        </div>
                    ) : (
                        <ControlCantidad
                            titulo="Cantidad"
                            valor={cantidadExtra}
                            setValor={setCantidadExtra}
                            min={1}
                        />
                    )}
                    <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 text-center">
                        <p className="text-xs uppercase text-gray-500 font-medium">
                            Nueva cantidad
                        </p>
                        <p className="text-2xl font-bold text-blue-700 mt-1"> 
                            {tienePresentacionCompra 
                                ? cantidadCompra > 0 
                                    ? `${cantidadCompra} ${
                                        producto.unidad_compra
                                    }${
                                        cantidadCompra !== 1 ? "s" : ""
                                    }${cantidadExtra > 0 
                                        ? ` + ${cantidadExtra} ${
                                                producto.unidad_stock
                                            }${
                                                cantidadExtra !== 1 
                                                    ? "s" 
                                                    : ""
                                            }` 
                                        : ""
                                    }` 
                                : `${cantidadExtra} ${
                                    producto.unidad_stock
                                }${
                                    cantidadExtra !== 1 ? "s" : ""
                                }` 
                            : `${cantidadExtra} ${
                                    producto.unidad_stock
                                }${
                                    cantidadExtra !== 1 ? "s" : ""
                            }`} 
                        </p>
                        {tienePresentacionCompra && (
                            <p className="text-xs text-gray-500 mt-1">
                                ({cantidad} {producto.unidad_stock}{cantidad !== 1 ? "s" : ""})
                            </p>
                        )}
                    </div>
                    <button
                        onClick={() => void guardar()}
                        disabled={loading || cantidad <= 0}
                        className={`w-full rounded-2xl py-3 font-semibold flex items-center justify-center gap-2 transition
                                ${
                                    loading || cantidad <= 0
                                        ? "bg-gray-400 cursor-not-allowed text-white"
                                        : "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                                }
                            `}
                    >
                        {loading ? (
                            <>
                                <Loader2 className="w-5 h-5 animate-spin"/>
                                Guardando...
                            </>
                        ) : (
                            "Guardar cambios"
                        )}
                    </button>
                </div>
            </div>
        </div>
    );

}