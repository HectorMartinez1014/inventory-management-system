import { X } from "lucide-react";
import type { ProductoPresentacion } from "../types";
import type { ProductoSurtido } from "../types/productoSurtido";

type Props ={
    abierto: boolean;
    productoActual: ProductoSurtido | null;
    opciones: ProductoPresentacion[];
    onClose: () => void;
    onSeleccionar: (producto: ProductoPresentacion) => void;
};

export default function ModalSeleccionPresentacion({abierto, productoActual, opciones, onClose, onSeleccionar}:Props) {
    if (!abierto || !productoActual) return null;

    return (
        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-100 p-4" onClick={onClose}>
            <div className="bg-white rounded-3xl w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h2 className="text-2xl font-bold">
                            Seleccionar presentación
                        </h2>
                        <p className="text-gray-500 mt-1">
                            {productoActual.nombre}
                        </p>
                    </div>
                    <button className="cursor-pointer rounded-full p-2 hover:bg-gray-100" onClick={onClose}>
                        <X size={24}/>
                    </button>
                </div>
                <div className="space-y-3 max-h-112.5 overflow-y-auto">
                    {opciones.map((p) => (
                        <button
                            key={p.id}
                            onClick={() => onSeleccionar(p)}
                            className="cursor-pointer w-full border rounded-2xl p-4 text-left hover:border-blue-500 hover:bg-blue-50 transition"
                        >
                            <div className="flex justify-between">
                                <div>
                                    <p className="font-semibold">
                                        {p.nombre}
                                    </p>
                                    <p className="text-sm text-gray-500">
                                        {p.codigo_barras}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="font-bold">
                                        {p.disponible} {p.unidad_stock}
                                    </p>
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    )
}