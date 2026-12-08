import type { ProductoCompra, PreciosProveedor } from "../types";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

type Props = {
    open: boolean;
    producto: ProductoCompra | null;
    proveedorId: number | null,
    precio: number;
    cantidadCompra: number;
    otrosPrecios: PreciosProveedor[];
    pesoTotal: number | null;
    setPesoTotal: (value: number | null) => void;
    onClose: () => void;
    onConfirm: (precio: number) => Promise<void> | void;
    setPrecio: (value: number) => void;
    setCantidad: (value: number) => void;
    precioCargando: boolean;
};

export default function ModalProducto({
    open,
    producto,
    proveedorId,
    precio,
    precioCargando,
    cantidadCompra,
    otrosPrecios,
    pesoTotal,
    setPesoTotal,
    onClose,
    onConfirm,
    setPrecio,
    setCantidad
}: Props) {

    const [precioFinal, setPrecioFinal] = useState(precio);
    const usaImpuesto = producto?.usa_impuesto === true;
    const tasa = producto?.impuesto === "IVA" ? 0.16 : producto?.impuesto === "ISR" ? 0.08 : 0;
    const inputCantidadRef = useRef<HTMLInputElement>(null);
    const [precioBase, setPrecioBase] = useState(
        usaImpuesto
            ? Number((precio / (1 + tasa)).toFixed(2))
            : precio
    );
    const importe = producto?.requiere_peso
        ? (pesoTotal ?? 0) * precioFinal
        : cantidadCompra * precioFinal;
    const inputPrecioFinalRef = useRef<HTMLInputElement>(null);
    const inputPrecioBase = useRef<HTMLInputElement>(null);
    const [confirmando, setConfirmando] = useState(false);
    const confirmandoRef = useRef(false);


    const cambiarPrecioBase = (valor: number) => {
        valor = Math.max(0, valor);
        setPrecioBase(valor);
        if (usaImpuesto) {
            setPrecioFinal(Number((valor *(1+tasa)).toFixed(2)))
        } else {
            setPrecioFinal(valor);
        }
    };

    const confirmar = async () => {
        if (precioCargando || confirmandoRef.current) return;

        if (producto?.requiere_peso && (!pesoTotal || pesoTotal <= 0)) {
            toast.error("Debes capturar el peso total");
            return;
        }
        if (!Number.isFinite(Number(precioFinal)) || Number(precioFinal) <= 0) {
            toast.error("El precio debe ser mayor a $0");
            return;
        }

        confirmandoRef.current = true;
        setConfirmando(true);

        try {
            setPrecio(precioFinal);
            await onConfirm(precioFinal);
        } catch (error) {
            console.error("Error al confirmar producto:", error);
            confirmandoRef.current = false;
            setConfirmando(false);
        }
    };

    useLayoutEffect(() => {
        if (!open) return;

        setPrecioFinal(precio);

        setPrecioBase(
            usaImpuesto
                ? Number((precio / (1 + tasa)).toFixed(2))
                : precio
        );
    }, [precio, producto?.id, open, usaImpuesto, tasa]);

    useEffect(() => {
        if (!open) {
            confirmandoRef.current = false;
            setConfirmando(false);
            return;
        }

        confirmandoRef.current = false;
        setConfirmando(false);
    }, [open, producto?.id]);

    const cambiarPrecioFinal = (valor: number) => {
        valor = Math.max(0, valor);
        setPrecioFinal(valor);
        if (usaImpuesto) {
            setPrecioBase(Number((valor/(1+tasa)).toFixed(2)));
        } else {
            setPrecioBase(valor);
        }
    }
    

    useEffect(() => {
        if (open) {
            setTimeout(() => {
                inputCantidadRef.current?.focus();
                inputCantidadRef.current?.select();
            }, 0)
        }
    }, [open]);

    useEffect(() => {
        if (!open) return;

        const manejarTecla = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                e.preventDefault();
                onClose();
            }
        };

        window.addEventListener("keydown", manejarTecla);

        return () => {
            window.removeEventListener("keydown", manejarTecla);
        };
    }, [open, onClose]);

    if (!open || !producto) return null;
    
    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
        onKeyDown={(e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                void confirmar();
            }
        }}
        >
            <div className="bg-white max-w-lg w-full rounded-2xl shadow-xl p-6 space-y-4">
                <div className="border-b pb-4">
                    <h2 className="text-xl font-bold">
                        {producto.nombre}
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                        Código: {producto.codigo_barras || "Sin código"}
                    </p>
                </div>
                <div className="grid grid-cols-2 gap-4">

                
                    <div>
                        <label className="text-sm text-gray-500">Precio sin impuesto</label>
                        <input 
                            type="number" 
                            onFocus={(e) => e.target.select()}
                            min={0}
                            disabled={precioCargando || !usaImpuesto}
                            step="0.01"
                            onKeyDown={(e) => {
                                if (e.key === "-") {
                                    e.preventDefault();
                                }
                                if (e.key === "ArrowDown") {
                                    e.preventDefault();
                                    inputPrecioFinalRef.current?.focus();
                                    inputPrecioFinalRef.current?.select();
                                }
                            }}
                            value={precioBase}
                            onChange={(e) => cambiarPrecioBase(Number(e.target.value))}
                            className={`w-full border rounded-xl p-3 outline-none transition ${
                                usaImpuesto
                                    ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                    : "border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed"
                            }`}
                        />
                    </div>
                    <div>
                        <label className="text-sm text-gray-500">
                            {usaImpuesto
                                ? `Precio final (${producto.impuesto})`
                                : "Precio"    
                            }
                        </label>
                        <input 
                            type="number" 
                            ref={inputPrecioFinalRef}
                            onFocus={(e) => e.target.select()}
                            disabled={precioCargando}
                            value={precioFinal}
                            min={0}
                            step="0.01"
                            onKeyDown={(e) => {
                                if (e.key === "-") {
                                    e.preventDefault();
                                }
                                if (e.key === "ArrowUp") {
                                    e.preventDefault();
                                    inputPrecioBase.current?.focus();
                                    inputPrecioBase.current?.select();
                                }
                                if (e.key === "ArrowDown") {
                                    e.preventDefault();
                                    inputCantidadRef.current?.focus();
                                    inputCantidadRef.current?.select();
                                }
                            }}
                            onChange={(e)=> 
                                cambiarPrecioFinal(Number(e.target.value))
                            }
                            className="w-full border border-gray-300 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                        />
                    </div>

                    
                    <div>
                        <label className="text-sm text-gray-500">Cantidad ({producto.unidad_compra})</label>
                        <input 
                            ref={inputCantidadRef}
                            onFocus={(e) => e.target.select()}
                            type="number" 
                            min={0}
                            step="0.01"
                            value={cantidadCompra}
                            onChange={(e) => setCantidad(Math.max(1, Number(e.target.value)))}
                            onKeyDown={(e) => {
                                if (e.key === "-") {
                                    e.preventDefault();
                                }
                                if (e.key === "ArrowUp") {
                                    e.preventDefault();
                                    inputPrecioFinalRef.current?.focus();
                                    inputPrecioFinalRef.current?.select();
                                }
                            }}
                            className="w-full border border-gray-300 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                            autoFocus
                        />
                        {producto.requiere_peso && (
                            <div>
                                <label className="text-sm text-gray-500">
                                    Peso total (kg)
                                </label>
                                <input
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    value={pesoTotal ?? ""}
                                    onChange={(e) =>
                                        setPesoTotal(
                                            e.target.value === ""
                                                ? null
                                                : Number(e.target.value)
                                        )
                                    }
                                    className="w-full border border-gray-300 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        )}
                    </div>
                    <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                        <p className="text-sm text-green-700">
                            {producto.requiere_peso
                                ? `${pesoTotal ?? 0} Kg x $${precioFinal.toFixed(2)}`
                                : `${cantidadCompra} x $${precioFinal.toFixed(2)}`
                            }
                        </p>

                        <p className="text-xl font-bold text-green-600">
                            Importe: ${importe.toFixed(2)}
                        </p>
                    </div>
                </div>
                <div>
                    <p className="text-sm text-gray-500 mb-2">
                        Otros Proveedores
                    </p>
                    <div className="max-h-40 overflow-y-auto space-y-1">
                        {otrosPrecios.map(p => (
                            <div 
                                key={p.id}
                                className={`flex justify-between p-2 rounded text-sm ${
                                    p.proveedor_id === proveedorId
                                    ? "bg-blue-100 font-semibold"
                                    : "bg-gray-50"
                                }`}
                            >
                                <span>{p.proveedores?.nombre}</span>
                                <span>{p.precio}</span>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                    <button
                        onClick={onClose}
                        className="px-5 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 transition font-medium cursor-pointer"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        onClick={() => void confirmar()}
                        disabled={precioCargando || confirmando}
                        className="px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 active:scale-95 transition font-semibold shadow-md cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {precioCargando
                            ? "Cargando precio..."
                            : confirmando
                                ? "Agregando..."
                                : "Agregar"}
                    </button>
                </div>
            </div>
        </div>
    );
}