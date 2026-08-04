import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { Plus, X } from "lucide-react";
import toast from "react-hot-toast";
import type { ProductoBase } from "../types";
import Autocomplete from "./AutoComplete";
import ModalNuevoProductoBase from "./modalNuevoProductoBase";

type Props = {
  onClose: () => void;
  onProductoCreado: () => void;
};

export default function ModalNuevoProducto({ onClose, onProductoCreado }: Props) {

  const [codigo_barras, setCodigo] = useState("");
  const [nombre, setNombre] = useState("");
  const [impuesto, setImpuesto] = useState<string | null>("IVA");
  const [precioVenta, setPrecioVenta] = useState("");
  const [precioMayoreo, setPrecioMayoreo] = useState("");
  const [stockMinimo, setStockMinimo] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [unidadStock, setUnidadStock] = useState("piezas");
  const [unidadCompra, setUnidadCompra] = useState("pieza");
  const [factorCompra, setFactorCompra] = useState(1);
  const [requierePeso, setRequierePeso] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [productoBaseId, setProductoBaseId] = useState<number | null>(null);
  const [productoBase, setProductoBase] = useState<ProductoBase[]>([]);
  const [modalProductoBase, setModalProductoBase] = useState(false);
  const codigoRef = useRef<HTMLInputElement>(null);
  const nombreRef = useRef<HTMLInputElement>(null);
  const piezasRef = useRef<HTMLInputElement>(null);
  const impuestoRef = useRef<HTMLSelectElement>(null);
  const precioVentaRef = useRef<HTMLInputElement>(null);
  const precioMayoreoRef = useRef<HTMLInputElement>(null);
  const stockMinimoRef = useRef<HTMLInputElement>(null);
  const guardarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    codigoRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
        if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  const validarCampos = () => {
    if(
        !codigo_barras ||
        !nombre ||
        !precioVenta ||
        !precioMayoreo ||
        !stockMinimo ||
        !unidadCompra ||
        !unidadStock ||
        !factorCompra
    ) {
        setErrorMsg("Debes llenar todos los campos");
        return false;
    }
    setErrorMsg("");
    return true;
  }

  const verficarCodigo = async () => {
    const { data } = await supabase
        .from("productos")
        .select("id")
        .eq("codigo_barras", codigo_barras)
        .maybeSingle();
    if (data) {
        setErrorMsg("Este código ya está registrado")
    }
  };

  const crearProducto = async () => {
    if (!validarCampos()) return;
    setGuardando(true);
    const { data: existente } = await supabase
    .from("productos")
    .select("id")
    .eq("codigo_barras", codigo_barras)
    .maybeSingle();

    if (existente) {
        setErrorMsg("Ya existe un producto con ese código de barras");
        codigoRef.current?.focus();
        return;
    }

    const { error } = await supabase
      .from("productos")
      .insert({
        codigo_barras,
        nombre,
        producto_base_id: productoBaseId,
        usa_impuesto: impuesto !== null,
        impuesto,
        precio_venta: Number(precioVenta),
        precio_mayoreo: Number(precioMayoreo),
        stock_minimo: Number(stockMinimo),
        unidad_stock: unidadStock,
        unidad_compra: unidadCompra,
        factor_compra: factorCompra,
        requiere_peso: requierePeso
      });

    if (!error) {
        toast.success("Producto guardado");
        setErrorMsg("");
        onProductoCreado();
            setTimeout(() => {
        }, 2000);
        
        setCodigo("");
        setNombre("");
        setPrecioVenta("");
        setPrecioMayoreo("");
        setStockMinimo("");
        setUnidadCompra("");
        setUnidadStock("");
        setFactorCompra(1);
        setProductoBaseId(null);
        setRequierePeso(false);
        codigoRef.current?.focus();
        setGuardando(false);
    } else {
      console.error(error);
    }
  };

  useEffect(() => {
    if (errorMsg) {
        const timer = setTimeout(() => setErrorMsg(""), 3000);
        return () => clearTimeout(timer);
    }
    }, [errorMsg]);

  useEffect(() => {
      document.body.style.overflow = "hidden";

      return () => {
        document.body.style.overflow = "auto";
      };
    }, []);

    useEffect(() => {
      const cargarProductosBase = async () => {
        const { data } = await supabase
          .from("productos_base")
          .select("*")
          .order("nombre");
        if (data) {
          setProductoBase(data);
        }
      };
      cargarProductosBase();
    }, [])

  const handleEnter = (
    e: React.KeyboardEvent,
    nextRef: React.RefObject<HTMLInputElement | HTMLSelectElement | HTMLButtonElement | null>
  ) => {
    if (e.key === "Enter") {
        e.preventDefault();
        nextRef.current?.focus();
    }
  };

  return (
    <>
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>

        {/* HEADER */}
        
        <div className="border-b px-6 py-4 flex justify-between items-start">
            
            <div>
                <h2 className="text-2xl font-bold text-gray-900">
                    Nuevo Producto
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                    Agrega un nuevo producto al inventario
                </p>
            </div>
            <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 transition cursor-pointer"
            >
                <X size={28} />
            </button>
        </div>
        {/* MENSAJES */}
        <div className="px-6 pt-4">
        {errorMsg && (
            <div className="bg-red-100 text-red-700 p-3 rounded mb-2">
            {errorMsg}
            </div>
        )}
        </div>
        {/* BODY */}
        <div className="p-6 space-y-4 overflow-y-auto">

          <div>
            <label className="text-sm text-gray-600">Código de barras</label>
            <input
              className="w-full border rounded-lg p-2 mt-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              value={codigo_barras}
              ref={codigoRef}
              placeholder="Clave"
              onChange={(e) => setCodigo(e.target.value)}
              onKeyDown={(e) => handleEnter(e, nombreRef)}
              onBlur={verficarCodigo}
            />
          </div>

          <div>
            <label className="text-sm text-gray-600">Nombre</label>
            <input
              className="w-full border rounded-lg p-2 mt-1 focus:ring-2 focus:ring-blue-500"
              value={nombre}
              ref={nombreRef}
              placeholder="Nombre del producto"
              onChange={(e) => setNombre(e.target.value)}
              onKeyDown={(e) => handleEnter(e, piezasRef)}
            />
          </div>

          <div>
            <label className="text-sm text-gray-600">Producto Base</label>
            <div className="flex justify-between">
              <Autocomplete
                items={productoBase}
                value={
                  productoBase.find(
                    p => p.id === productoBaseId
                  ) ?? null
                }
                getLabel={(p) => p.nombre}
                placeholder="Buscar producto base..."
                onChange={(producto) =>
                  setProductoBaseId(
                    producto?.id ?? null
                  )
                }
              />
              <button
                type="button"
                onClick={() => setModalProductoBase(true)}
                className="h-11 w-11 rounded-lg bg-blue-600 text-white hover:bg-blue-700 flex items-center justify-center cursor-pointer"
              >
                <Plus/>
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Opcional. Úsalo cuando este producto pertenezca a un producto base
            </p>
          </div>

          {/* GRID */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div>
              <label className="text-gray-600 text-sm">
                Unidad Stock
              </label>
              <select
                value={unidadStock}
                onChange={(e) => setUnidadStock(e.target.value)}
                className="w-full border rounded-lg p-2 mt-1"
              >
                <option value="pieza">Pieza</option>
                <option value="rollo">Rollo</option>
                <option value="kg">kg</option>
                <option value="caja">Caja</option>
                <option value="bulto">Bulto</option>
              </select>
            </div>
            {unidadStock === "rollo" && (
              <div className="col-span-2">
                <label className="flex items-start gap-2 mt-3 text-sm text-gray-600">
                  <input 
                    type="checkbox"
                    checked={requierePeso}
                    onChange={(e) => setRequierePeso(e.target.checked)}
                    className="mt-1"
                  />
                  Este producto requiere capturar peso total al comprar
                </label>
              </div>
            )}
            </div>
            <div>
              <label className="text-gray-600 text-sm">
                Unidad de Compra
              </label>
              <select
                value={unidadCompra}
                onChange={(e) => setUnidadCompra(e.target.value)}
                className="w-full border rounded-lg p-2 mt-1"
              >
                <option value="pieza">Pieza</option>
                <option value="caja">Caja</option>
                <option value="bulto">Bulto</option>
                <option value="kg">Kg</option>
              </select>
            </div>
            <div>
              <label className="text-gray-600 text-sm">
                Factor de compra
              </label>
              <input 
                type="number" 
                step="0.01"
                value={factorCompra}
                onChange={(e) => setFactorCompra(Number(e.target.value))}
                className="w-full border rounded-lg p-2 mt-1"
              />
            </div>
            <div>
              <label className="text-sm text-gray-600 block mb-1">Impuesto</label>
              <div>
                <label className="flex items-center gap-2 text-sm">
                  <input 
                    type="checkbox" 
                    className="w-4 h-4 accent-blue-600"
                    checked={impuesto !== null}
                    onChange={(e) => 
                      setImpuesto(e.target.checked ? "IVA" : null)
                    }
                  />
                  Usa Impuesto
                </label>
                {impuesto && (
                <select
                  className="w-full border rounded-lg p-2 mt-1 focus:ring-2 focus:ring-blue-500"
                  value={impuesto}
                  ref={impuestoRef}
                  onChange={(e) => setImpuesto(e.target.value)}
                  onKeyDown={(e) => handleEnter(e, precioVentaRef)}
                >
                  <option value="IVA">IVA</option>
                  <option value="ISR">ISR</option>
                </select>
                )}
              </div>
            </div>

            <div>
              <label className="text-sm text-gray-600">Precio Venta</label>
             <input
                inputMode="decimal"
                type="number"
                ref={precioVentaRef}
                className="w-full border rounded-lg p-2 mt-1 focus:ring-2 focus:ring-blue-500"
                value={precioVenta}
                placeholder="Precio Venta"
                onChange={(e) => setPrecioVenta(String(Math.max(0, Number(e.target.value))))}
                onKeyDown={(e) => handleEnter(e, precioMayoreoRef)}
              />
            </div>

            <div>
              <label className="text-sm text-gray-600">Precio Mayoreo</label>
              <input
                inputMode="decimal"
                type="number"
                ref={precioMayoreoRef}
                className="w-full border rounded-lg p-2 mt-1 focus:ring-2 focus:ring-blue-500"
                value={precioMayoreo}
                placeholder="Precio Mayoreo"
                onChange={(e) => setPrecioMayoreo(String(Math.max(0, Number(e.target.value))))}
                onKeyDown={(e) => handleEnter(e, stockMinimoRef)}
              />
            </div>

            <div>
              <label className="text-sm text-gray-600">Stock mínimo</label>
              <input
                type="number"
                ref={stockMinimoRef}
                className="w-full border rounded-lg p-2 mt-1 focus:ring-2 focus:ring-blue-500"
                value={stockMinimo}
                placeholder="Min Stock"
                onChange={(e) => setStockMinimo(String(Math.max(0, Number(e.target.value))))}
                onKeyDown={(e) => handleEnter(e, guardarRef)}
              />
            </div>

          </div>

        </div>

        <div className="border-t px-6 py-4 flex flex-col-reverse sm:flex-row justify-end gap-3">

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 rounded-lg border hover:bg-gray-100 cursor-pointer"
          >
            Cancelar
          </button>

          <button
            ref={guardarRef}
            disabled={guardando}
            onClick={crearProducto}
            className="w-full sm:w-auto px-5 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
          >
            {guardando ? "Guardando..." : "Guardar Producto"}
          </button>

        </div>

      </div>

    </div>
    {modalProductoBase && (
        <ModalNuevoProductoBase
          onClose={() => setModalProductoBase(false)}
          onCreated={(nuevoProducto) => {
            setProductoBase(prev => [
              ...prev,
              nuevoProducto
            ].sort((a,b) => a.nombre.localeCompare(b.nombre)));
            setProductoBaseId(nuevoProducto.id);
            setModalProductoBase(false);
          }}
        />
      )}
    </>
    
  );
}