import type { Producto } from "../types";

type Props = {
    producto: Producto;
    onClose: () => void;
}

export default function ModalDetalleProducto({ producto, onClose }: Props) {
    if (!producto) return null;
    return(
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
            <div className="bg-white rounded-x1 shadow-xl w-full max-w-md p-6">
                <div className="flex justify-between mb-4">
                    <h2 className="text-xl font-bold">Detalle del Producto</h2>
                    <button className="cursor-pointer" onClick={onClose}>x</button>
                </div>
                <div className="space-y-2 text-sm">
                    <p><strong>Código:</strong> {producto.codigo_barras}</p>
                    <p><strong>Nombre:</strong> {producto.nombre}</p>
                    <p><strong>Piezas:</strong> {producto.piezas}</p>
                    <p><strong>Impuesto:</strong> {producto.impuesto}</p>
                    <p><strong>Precio Venta:</strong> {producto.precio_venta}</p>
                    <p><strong>Precio Mayorero:</strong> {producto.precio_mayoreo}</p>
                </div>
                <div className="mt-6 flex justify-end">
                    <button
                        onClick={onClose}
                        className="bg-gray-300 px-4 py-2 rounded cursor-pointer" 
                    >
                        Cerrar
                    </button>
                </div>
            </div>

        </div>
    );
}