import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { Plus, X, Package, DollarSign, Truck, Settings2, Boxes, Scale } from "lucide-react";
import toast from "react-hot-toast";
import type { ProductoBase, Proveedor } from "../types";
import Autocomplete from "./AutoComplete";
import ModalNuevoProductoBase from "./modalNuevoProductoBase";
import { useModalEscape } from "../hooks/useModalEscape";
import { useModalScroll } from "../hooks/useModalScroll";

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
  const [stockObjetivo, setStockObjetivo] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [unidadStock, setUnidadStock] = useState("caja");
  const [unidadCompra, setUnidadCompra] = useState("caja");
  const [factorCompra, setFactorCompra] = useState(1);
  const [requierePeso, setRequierePeso] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [productoBaseId, setProductoBaseId] = useState<number | null>(null);
  const [productoBase, setProductoBase] = useState<ProductoBase[]>([]);
  const [modalProductoBase, setModalProductoBase] = useState(false);
  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [proveedorId, setProveedorId] = useState<number | null>(null);
  const [precioInicial, setPrecioInicial] = useState("");
  const codigoRef = useRef<HTMLInputElement>(null);
  const nombreRef = useRef<HTMLInputElement>(null);
  const stockObjetivoRef = useRef<HTMLInputElement>(null);
  const precioInicialRef = useRef<HTMLInputElement>(null);
  const precioVentaRef = useRef<HTMLInputElement>(null);
  const precioMayoreoRef = useRef<HTMLInputElement>(null);
  const stockMinimoRef = useRef<HTMLInputElement>(null);
  const guardarRef = useRef<HTMLButtonElement>(null);

  const unidadCompraRequierePeso =
    unidadCompra === "kg" || unidadCompra === "bulto";

  const necesitaFactorCompra = unidadCompra !== unidadStock;

  useEffect(() => {
    codigoRef.current?.focus();
  }, []);


  useEffect(() => {
    const cargarDatos = async () => {
      const [{ data: bases }, { data: proveedoresData }] =
        await Promise.all([
          supabase
            .from("productos_base")
            .select("*")
            .eq("activo", true)
            .order("nombre"),

          supabase
            .from("proveedores")
            .select("id, nombre, telefono, email, activo")
            .eq("activo", true)
            .order("nombre"),
        ]);
      if (bases) {
        setProductoBase(bases);
      }

      if (proveedoresData) {
        setProveedores(proveedoresData);
      }
    };
    cargarDatos();
  }, []);

  useEffect(() => {
    if (!unidadCompraRequierePeso) {
      setRequierePeso(false);
    }
  }, [unidadCompraRequierePeso]);

  useEffect(() => {
    if (!necesitaFactorCompra) {
      setFactorCompra(1);
    }
  }, [necesitaFactorCompra]);

  const validarCampos = () => {
    if (!codigo_barras.trim()) {
      setErrorMsg("Debes ingresar el código de barras");
      codigoRef.current?.focus();
      return false;
    }
    if (!nombre.trim()) {
      setErrorMsg("Debes ingresar el nombre del producto");
      nombreRef.current?.focus();
      return false;
    }
    if (
        precioVenta.trim() === "" ||
        !Number.isFinite(Number(precioVenta)) ||
        Number(precioVenta) < 0
    ) {
        setErrorMsg("Debes ingresar un precio de venta válido");
        precioVentaRef.current?.focus();
        return false;
    }

    if (
        precioMayoreo.trim() === "" ||
        !Number.isFinite(Number(precioMayoreo)) ||
        Number(precioMayoreo) < 0
    ) {
        setErrorMsg("Debes ingresar un precio de mayoreo válido");
        precioMayoreoRef.current?.focus();
        return false;
    }
    if (!stockMinimo || Number(stockMinimo) < 0) {
      setErrorMsg("Debes ingresar el stock mínimo");
      stockMinimoRef.current?.focus();
      return false;
    }
    if (!stockObjetivo || Number(stockObjetivo) < 0) {
      setErrorMsg("Debes ingresar el stock objetivo");
      stockObjetivoRef.current?.focus();
      return false;
    }
    if (!unidadStock) {
      setErrorMsg("Debes seleccionar la unidad de stock");
      return false;
    }
    if (!unidadCompra) {
      setErrorMsg("Debes seleccionar la unidad de compra");
      return false;
    }
    if (necesitaFactorCompra && (!factorCompra || factorCompra <= 0)) {
      setErrorMsg("Debes indicar cuántas unidades de stock contiene cada unidad de compra");
      return false;
    }

    if (proveedorId !== null && !precioInicial) {
      setErrorMsg("Si seleccionas un proveedor debes ingresar su precio inicial");
      precioInicialRef.current?.focus();
      return false;
    }

    if (proveedorId === null && precioInicial) {
      setErrorMsg("Selecciona el proveedor correspondiente al precio inicial");
      return false;
    }

    if (precioInicial && Number(precioInicial) < 0) {
      setErrorMsg("El precio inicial no puede ser negativo");
      return false;
    }
    setErrorMsg("");
    return true;
  };

  const verficarCodigo = async () => {
    if (!codigo_barras.trim()) return;
    const { data } = await supabase
      .from("productos")
      .select("id")
      .eq("codigo_barras", codigo_barras.trim())
      .maybeSingle();
    if (data) {
      setErrorMsg("Este código ya está registrado");
    }
  };

  const crearProducto = async () => {
    if (!validarCampos()) return;
    setGuardando(true);
    setErrorMsg("");
    try {
      const { data: existente, error: errorBusqueda } = await supabase
        .from("productos")
        .select("id")
        .eq("codigo_barras", codigo_barras.trim())
        .maybeSingle();

      if (errorBusqueda) {
        throw errorBusqueda;
      }

      if (existente) {
        setErrorMsg("Ya existe un producto con ese código de barras");
        codigoRef.current?.focus();
        return;
      }

      const { data: nuevoProducto, error: errorProducto } = await supabase
        .from("productos")
        .insert({
          codigo_barras: codigo_barras.trim(),
          nombre: nombre.trim(),
          producto_base_id: productoBaseId,
          usa_impuesto: impuesto !== null,
          impuesto,
          precio_venta: Number(precioVenta),
          precio_mayoreo: Number(precioMayoreo),
          stock_minimo: Number(stockMinimo),
          stock_objetivo: Number(stockObjetivo),
          unidad_stock: unidadStock,
          unidad_compra: unidadCompra,
          factor_compra: necesitaFactorCompra
            ? Number(factorCompra)
            : 1,
          requiere_peso: unidadCompraRequierePeso
            ? requierePeso
            : false,
        })
        .select("id")
        .single();

      if (errorProducto) {
        throw errorProducto;
      }
      if (!nuevoProducto) {
        throw new Error("No se pudo obtener el producto creado");
      }

      if (proveedorId !== null && precioInicial) {
        const { error: errorPrecio } = await supabase
          .from("precios_producto")
          .insert({
            producto_id: nuevoProducto.id,
            proveedor_id: proveedorId,
            precio: Number(precioInicial),
          });
        if (errorPrecio) {
          await supabase
            .from("productos")
            .delete()
            .eq("id", nuevoProducto.id)
          throw errorPrecio;
        }
      }
      toast.success("Producto guardado correctamente");
      onProductoCreado();

      setCodigo("");
      setNombre("");
      setPrecioVenta("");
      setPrecioMayoreo("");
      setStockMinimo("");
      setStockObjetivo("");
      setUnidadCompra("pieza");
      setUnidadStock("pieza");
      setFactorCompra(1);
      setRequierePeso(false);
      setProductoBaseId(null);
      setProveedorId(null);
      setPrecioInicial("");
      setImpuesto("IVA");
      setErrorMsg("");

      codigoRef.current?.focus();
    } catch (error) {
      console.error(error);
      console.error("ERROR AL CREAR PRODUCTO:", error);
      setErrorMsg("Ocurrio un error al guardar el producto. Intenta nuevamente.");
    } finally {
      setGuardando(false);
    }
  };

  useEffect(() => {
    if (!errorMsg) return;

    const timer = setTimeout(() => { setErrorMsg(""); }, 4000);
    return () => clearTimeout(timer);

  }, [errorMsg]);

  const handleEnter = (
    e: React.KeyboardEvent,
    nextRef: React.RefObject<HTMLInputElement | HTMLSelectElement | HTMLButtonElement | null>
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      nextRef.current?.focus();
    }
  };

  const inputClass = "mt-1 h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";
  const selectClass = "mt-1 h-11 w-full cursor-pointer rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";
  const sectionTitleClass = "flex items-center gap-2 text-sm font-bold text-gray-800";

  const cerrarModal = () => {
    if (!guardando) {
        onClose();
    }
  };

  useModalEscape(
      true,
      cerrarModal,
      guardando || modalProductoBase
  );

  useModalScroll(true);

  return (
    <>
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 sm:p-5 z-50">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[88vh] sm:max-h-[94vh] flex flex-col overflow-hidden">
          <div className="border-b border-gray-100 bg-white px-5 sm:px-6 py-4 flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 shrink-0">
                <Package size={22} />
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
                  Nuevo Producto
                </h2>
                <p className="mt-0.5 text-xs text-gray-500 sm:text-sm">
                  Agrega un nuevo producto al inventario
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={cerrarModal}
              disabled={guardando || modalProductoBase}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X size={20} />
            </button>
          </div>
          {errorMsg && (
            <div className="px-5 pt-4 sm:px-6">
              <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-700">
                <div className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-red-500" />
                {errorMsg}
              </div>
            </div>
          )}
          <div className="overflow-y-auto px-5 py-5 sm:px-6">

            <div className="space-y-6">
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <div className={sectionTitleClass}>
                    <Package size={17} className="text-blue-600" />
                    Información básica
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs text-gray-600 font-semibold">Código de barras</label>
                    <input
                      className={inputClass}
                      value={codigo_barras}
                      ref={codigoRef}
                      placeholder="Clave"
                      onChange={(e) => setCodigo(e.target.value)}
                      onKeyDown={(e) => handleEnter(e, nombreRef)}
                      onBlur={verficarCodigo}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-600 font-semibold">Nombre</label>
                    <input
                      className={inputClass}
                      value={nombre}
                      ref={nombreRef}
                      placeholder="Nombre del producto"
                      onChange={(e) => setNombre(e.target.value)}
                      onKeyDown={(e) => handleEnter(e, precioVentaRef)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-gray-600">Producto Base</label>
                    <div className="mt-1 flex gap-2">
                      <div className="min-w-0 flex-1">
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
                      </div>
                      <button
                        type="button"
                        onClick={() => setModalProductoBase(true)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 active:scale-95 cursor-pointer"
                        title="Crear producto base"
                      >
                        <Plus size={19} />
                      </button>
                    </div>
                    <p className="mt-1.5 text-[11px] text-gray-400">
                      Opcional. Permite relacionar este producto con una catgoría base
                    </p>
                  </div>
                </div>
              </section>
              <section className="border-t border-gray-100 pt-5">
                <div className="mb-3 flex items-center gap-2">
                  <Settings2 size={17} className="text-blue-600" />
                  <h3 className={sectionTitleClass}>
                    Inventario y unidades
                  </h3>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-gray-600">Unidad de stock</label>
                    <select
                      value={unidadStock}
                      onChange={(e) => setUnidadStock(e.target.value)}
                      className={selectClass}
                    >
                      <option value="pieza">Pieza</option>
                      <option value="rollo">Rollo</option>
                      <option value="kg">kg</option>
                      <option value="caja">Caja</option>
                      <option value="bulto">Bulto</option>
                    </select>
                    <p  className="mt-1 text-[11px] text-gray-400">
                      Unidad en la que se controla el inventario.
                    </p>
                  </div>
                  <div>
                    <label className="text-gray-600 text-xs font-semibold">
                      Unidad de Compra
                    </label>
                    <select
                      value={unidadCompra}
                      onChange={(e) => setUnidadCompra(e.target.value)}
                      className={selectClass}
                    >
                      <option value="pieza">Pieza</option>
                      <option value="caja">Caja</option>
                      <option value="bulto">Bulto</option>
                      <option value="kg">Kg</option>
                    </select>
                    <p className="mt-1 text-[11px] text-gray-400">
                      Unidad utilizada al registrar compras.
                    </p>
                  </div>
                  {necesitaFactorCompra && (
                    <div className="sm:col-span-2">
                      <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3.5">
                        <div className="flex items-start gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                            <Boxes size={18}/>
                          </div>
                          <div className="min-w-0 flex-1">
                            <label className="text-gray-700 text-xs font-bold">
                              Factor de compra
                            </label>
                            <p className="mt-0.5 text-[11px] leading-4 text-gray-500">
                              Indica cuántas unidades de stock contiene una unidad de compra.
                            </p>
                            <input
                              type="number"
                              step="0.01"
                              min="0.01"
                              value={factorCompra}
                              onChange={(e) => setFactorCompra(Math.max(0, Number(e.target.value)))}
                              className="mt-3 h-10 w-full rounded-lg border border-blue-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 sm:max-w-xs"
                            />
                            <p className="mt-2 text-[11px] font-medium text-blue-700">
                              Ejemplo: si una caja contiene 20 piezas, escribe 20 
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  {unidadCompraRequierePeso && (
                    <div className="sm:col-span-2">
                      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3.5 transition hover:bg-gray-100">
                        <input
                        type="checkbox"
                        checked={requierePeso}
                        onChange={(e) => setRequierePeso(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-blue-600"
                        />
                        <div>
                          <div className="flex items-start gap-2">
                            <Scale size={16} className="text-gray-600"/>
                            <span className="text-sm font-semibold text-gray-700">
                              Requiere capturar peso
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] leading-4 text-gray-500">
                            Se solicitará el peso total durante el registro de compras
                          </p>
                        </div>
                        </label>
                    </div>
                  )}
                  <div>
                    <label className="text-xs font-semibold text-gray-600">Stock mínimo</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      ref={stockMinimoRef}
                      className={inputClass}
                      value={stockMinimo}
                      placeholder="Ej. 10"
                      onChange={(e) => setStockMinimo(String(Math.max(0, Number(e.target.value))))}
                      onKeyDown={(e) => handleEnter(e, stockObjetivoRef)}
                    />
                    <p className="mt-1 text-[11px] text-gray-400">
                      Punto en el que se considera que hay poco inventario.
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">Stock objetivo</label>
                    <input 
                      type="number" 
                      ref={stockObjetivoRef}
                      min="0"
                      step="0.01"
                      value={stockObjetivo}
                      placeholder="Ej. 30"
                      onChange={(e) => 
                        setStockObjetivo(String(Math.max(0, Number(e.target.value))))
                      }
                      onKeyDown={(e) => handleEnter(e, precioInicialRef)}
                      className={inputClass}
                    />
                    <p className="mt-1 text-[11px] text-gray-400">
                      Cantidad deseada para mantener disponible.
                    </p>
                  </div>
                </div>
              </section>
              <section className="border-t border-gray-100 pt-5">
                <div className="mb-3 flex items-center gap-2">
                  <DollarSign size={17} className="text-blue-600"/>
                  <h3 className={sectionTitleClass}>
                    Precios de venta
                  </h3>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-gray-600">Precio de venta</label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">$</span>
                      <input
                        inputMode="decimal"
                        type="number"
                        min="0"
                        step="0.01"
                        ref={precioVentaRef}
                        className={`${inputClass} pl-8`}
                        value={precioVenta}
                        placeholder="0.00"
                        onChange={(e) => setPrecioVenta(String(Math.max(0, Number(e.target.value))))}
                        onKeyDown={(e) => handleEnter(e, precioMayoreoRef)}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">Precio Mayoreo</label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">$</span>
                      <input
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        type="number"
                        ref={precioMayoreoRef}
                        className={`${inputClass} pl-8`}
                        value={precioMayoreo}
                        placeholder="0.00"
                        onChange={(e) => setPrecioMayoreo(String(Math.max(0, Number(e.target.value))))}
                        onKeyDown={(e) => handleEnter(e, stockMinimoRef)}
                      />
                    </div>
                  </div>
                </div>
              </section>
              <section className="border-t border-gray-100 pt-5">
                <div className="mb-1 flex items-center gap-2">
                  <Truck size={17} className="text-emerald-600"/>
                  <h3 className={sectionTitleClass}>
                    Proveedor y costo inicial
                  </h3>
                </div>
                <p className="mb-3 text-[11px] leading-4 text-gray-400">
                  Opcional. Puedes registrar un proveedor y su precio inicial. Después podrás agregar otros proveedores y precios desde el apartado de proveedores o compras.
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-gray-600">
                      Proveedor inicial
                    </label>
                    <select
                      value={proveedorId ?? ""}
                      onChange={(e) =>
                        setProveedorId(e.target.value ? Number(e.target.value) : null)
                      }
                      className={selectClass}
                    >
                      <option value="">Sin proveedor</option>
                      {proveedores.map((proveedor) => (
                        <option value={proveedor.id} key={proveedor.id}>{proveedor.nombre}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                      <label className="text-xs font-semibold text-gray-600">Precio de compra inicial</label>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-400">$</span>
                        <input
                          ref={precioInicialRef}
                          type="number"
                          min="0"
                          step="0.01"
                          inputMode="decimal"
                          value={precioInicial}
                          placeholder="0.00"
                          disabled={proveedorId === null}
                          onChange={(e) => 
                            setPrecioInicial(String(Math.max(0, Number(e.target.value))))
                          }
                          onKeyDown={(e) => handleEnter(e, guardarRef)}
                          className={`${inputClass} pl-8 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400`}
                        />
                      </div>
                  </div>
                </div>
                {proveedores.length === 0 && (
                  <div className="mt-3 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2.5 text-xs text-amber-700">
                    No hay proveedores activos registrados. Puedes crear el producto sin proveedor y agregarlo posteriormente.
                  </div>
                )}
              </section>
              <section className="border-t border-gray-100 pt-5">
                <div className="mb-3 flex items-center gap-2">
                  <Settings2 size={17} className="text-gray-600"/>
                  <h3 className={sectionTitleClass}>
                    Impuestos
                  </h3>
                </div>
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-3.5">
                  <label className="flex items-center cursor-pointer gap-3">
                    <input
                      type="checkbox"
                      className="w-4 h-4 accent-blue-600"
                      checked={impuesto !== null}
                      onChange={(e) =>
                        setImpuesto(e.target.checked ? "IVA" : null)
                      }
                    />
                    <span className="text-sm font-semibold text-gray-700">
                      Este producto utiliza impuesto.
                    </span>
                  </label>
                  {impuesto && (
                    <select
                      className="mt-3 h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 sm:max-w-xs"
                      value={impuesto}
                      onChange={(e) => setImpuesto(e.target.value)}
                    >
                      <option value="IVA">IVA</option>
                      <option value="ISR">ISR</option>
                    </select>
                  )}
                </div>
              </section>
            </div>
          </div>
          <div className="flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50/70 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">

            <button
              type="button"
              onClick={cerrarModal}
              disabled={guardando || modalProductoBase}
              className="disabled:cursor-not-allowed disabled:opacity-50 h-11 w-full rounded-xl border border-gray-200 bg-white px-5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 sm:w-auto cursor-pointer"
            >
              Cancelar
            </button>

            <button
              ref={guardarRef}
              disabled={guardando || modalProductoBase}
              onClick={crearProducto}
              className="h-11 w-full rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto cursor-pointer"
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
            ].sort((a, b) => a.nombre.localeCompare(b.nombre)));
            setProductoBaseId(nuevoProducto.id);
            setModalProductoBase(false);
          }}
        />
      )}
    </>

  );
}