export default function Sidebar() {
    return (
        <div className="w-64 h-screen bg-gray-900 text-white p-4">
            <h1 className="text-x1 font-bold mb-6">Bodega</h1>

            <nav className="flex flex-col gap-3">
                <a href="#" className="hover:bg-gray-700 p-2 rounded">
                    Dashboard
                </a>
                <a href="#" className="hover:bg-gray-700 p-2 rounded">
                    Inventario
                </a>
                <a href="#" className="hover:bg-gray-700 p-2 rounded">
                    Compras
                </a>
                <a href="#" className="hover:bg-gray-700 p-2 rounded">
                    Listas Tiendas
                </a>

                <a href="#" className="hover:bg-gray-700 p-2 rounded">
                    Proveedores
                </a>
            </nav>
        </div>
    );
}