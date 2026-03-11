import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";

type Producto = {
  id: number;
  nombre: string;
  stock_actual: number;
};

export default function TablaStock() {
  const [productos, setProductos] = useState<Producto[]>([]);

  useEffect(() => {
    const fetchProductos = async () => {
      const { data, error } = await supabase
        .from("stock_bodega")
        .select("*");

      if (!error && data) {
        setProductos(data);
      }
    };

    fetchProductos();
  }, []);

  const getStockColor = (stock: number) => {
    if (stock === 0) return "text-red-600 font-bold";
    if (stock < 10) return "text-yellow-600 font-semibold";
    return "text-green-600";
  };

  return (
    <div>

      <h2 className="text-xl font-semibold mb-4">
        Stock Actual
      </h2>

      <table className="w-full border-collapse">

        <thead>
          <tr className="bg-gray-200 text-left">
            <th className="p-3">Producto</th>
            <th className="p-3">Stock</th>
          </tr>
        </thead>

        <tbody>
          {productos.map((p) => (
            <tr
              key={p.id}
              className="border-b hover:bg-gray-50"
            >
              <td className="p-3">{p.nombre}</td>

              <td className={`p-3 ${getStockColor(p.stock_actual)}`}>
                {p.stock_actual}
              </td>

            </tr>
          ))}
        </tbody>

      </table>

    </div>
  );
}