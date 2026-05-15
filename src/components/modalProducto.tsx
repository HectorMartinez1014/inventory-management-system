import type { Producto, PreciosProveedor } from "../types";
import { useEffect, useRef, useState } from "react";

type Props = {
    open: boolean;
    producto: Producto | null;
    proveedorId: number | null,
    precio: number;
    cantidad: number;
    otrosPrecios: PreciosProveedor[];
    onClose: () => void;
    onConfirm: (precio: number) => void;
    setPrecio: (value: number) => void;
    setCantidad: (value: number) => void;
};

export default function ModalProducto({
    open,
    producto,
    proveedorId,
    precio,
    cantidad,
    otrosPrecios,
    onClose,
    onConfirm,
    setPrecio,
    setCantidad
}: Props) {
    const impuestoActivo = producto?.usa_impuesto ?? true;
    const [usarImpuesto, setUsarImpuesto] = useState(impuestoActivo);
    const [precioFinal, setPrecioFinal] = useState(precio);
    const tasa = producto?.impuesto === "IVA" ? 0.16 : producto?.impuesto === "ISR" ? 0.08 : 0;
    const inputCantidadRef = useRef<HTMLInputElement>(null);
    const [precioBase, setPrecioBase] = useState(
        impuestoActivo
            ? Number((precio / (1 + tasa)).toFixed(2))
            : precio
    );
    const inputPrecioFinalRef = useRef<HTMLInputElement>(null);
    const inputPrecioBase = useRef<HTMLInputElement>(null);


    const cambiarPrecioBase = (valor: number) => {
        valor = Math.max(0, valor);
        setPrecioBase(valor);
        if (usarImpuesto) {
            setPrecioFinal(Number((valor *(1+tasa)).toFixed(2)))
        } else {
            setPrecioFinal(valor);
        }
    };

    const cambiarPrecioFinal = (valor: number) => {
        valor = Math.max(0, valor);
        setPrecioFinal(valor);
        if (usarImpuesto) {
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

    if (!open || !producto) return null;
    
    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
        onKeyDown={(e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    setPrecio(precioFinal);
                    onConfirm(precioFinal);
                }
             }}
        >
            <div className="bg-white max-w-lg w-full rounded-2xl shadow-xl p-6 space-y-4">
                <div className="border-b pb-4">
                    <h2 className="text-xl font-bold">
                        {producto.nombre}
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                        Código: {producto.codigo_barras}
                    </p>
                </div>
                <div className="grid grid-cols-2 gap-4">

                
                    <div>
                        <label className="text-sm text-gray-500">Precio sin impuesto</label>
                        <input 
                            type="number" 
                            onFocus={(e) => e.target.select()}
                            min={0}
                            ref={inputPrecioBase}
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
                            disabled={!usarImpuesto}
                            onChange={(e) => cambiarPrecioBase(Number(e.target.value))}
                            className="w-full border border-gray-300 rounded-xl p-3 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                        />
                    </div>
                    <div>
                        <label className="text-sm text-gray-500">
                            Precio Final {usarImpuesto && `(${producto.impuesto})`}
                        </label>
                        <input 
                            type="number" 
                            ref={inputPrecioFinalRef}
                            onFocus={(e) => e.target.select()}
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
                        <label className="text-sm text-gray-500">Cantidad</label>
                        <input 
                            ref={inputCantidadRef}
                            onFocus={(e) => e.target.select()}
                            type="number" 
                            min={0}
                            step="0.01"
                            value={cantidad}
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
                    </div>
                    <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                        <p className="text-sm text-green-700">
                            {cantidad} × ${precioFinal.toFixed(2)}
                        </p>

                        <p className="text-xl font-bold text-green-600">
                            Importe: ${(precioFinal * cantidad).toFixed(2)}
                        </p>
                    </div>
                </div>
                {producto.usa_impuesto && (
                        <div className="space-y-2">
                            <label className="flex items-center gap-2 text-sm">
                                <input 
                                    checked={usarImpuesto}
                                    onChange={(e) => {
                                        const activo = e.target.checked;
                                        setUsarImpuesto(activo);
                                        if (!activo) {
                                            setPrecioBase(precioFinal);
                                        } else {
                                            setPrecioBase(
                                                Number((precioFinal / (1 + tasa)).toFixed(2))
                                            );
                                        }
                                    }}
                                    type="checkbox" 
                                />
                                Usar impuesto
                            </label>
                        </div>
                    )}
                    {usarImpuesto && (
                        <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2">
                            Impuesto aplicado: {producto.impuesto} ({(tasa * 100).toFixed(0)}%)
                        </div>
                    )}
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
                        onClick={() => {
                            setPrecio(precioFinal);
                            onConfirm(precioFinal);
                        }}
                        className="px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 active:scale-95 transition font-semibold shadow-md cursor-pointer"
                    >
                        Agregar
                    </button>
                </div>
            </div>
        </div>
    );
}