import { useCallback, useEffect, useState } from "react";
import { Package, Store, ClipboardList, RefreshCw, ArrowUpRight, ArrowDownRight, Boxes,  ChevronRight, ChartNoAxesCombined, CalendarDays, AlertTriangle, ArrowLeftRight, CirclePlus, CircleMinus, History, Package2, ClipboardCheck } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

type ResumenValorInventario = {
  valor_total: number;
  productos_valuados: number;
  productos_sin_costo: number;
  existencias_sin_valor: number;
};

type Indicadores = {
  productosActivos: number;
  productosStockBajo: number;
  sucursalesActivas: number;
  listasPendientes: number;
}

type ProductoStock = {
  id: number;
  nombre: string;
  codigo_barras: string | null;
  unidad_stock: string;
  stock_actual: number;
  stock_minimo: number | null;
};

type SucursalOption = {
  id: number;
  nombre: string;
};

type ResumenFinanciero = {
  ventas: number;
  ganancia: number;
  gastos: number;
}


type MesFinanciero = {
  clave: string;
  etiqueta: string;
  ventas: number;
  ganancia: number;
  gastos: number;
};

type OperacionesPendientes = {
  pedidos: number;
  traspasos: number;
  traspasosConDiferencia: number;
};

type ResumenStock = {
  enStock: number;
  stockBajo: number;
  agotados: number;
};

type CompraReciente = {
  id: number;
  folio: string | null;
  created_at: string;
  total: number | null;
  proveedor: {
    nombre: string;
  } | null;
  detalle_compra: {
    id: number;
  }[];
};

type MovimientoRecientes = {
  id: number;
  tipo: string;
  origen: string | null;
  cantidad: number;
  created_at: string;
  observaciones: string | null;
  signo_ajuste: number;
  producto: {
    nombre: string;
    codigo_barras: string | null;
    unidad_stock: string;
  } | null;
  usuario: {
    nombre: string;
  } | null;
};


const iniciales: Indicadores = {
  productosActivos: 0,
  productosStockBajo: 0,
  sucursalesActivas: 0,
  listasPendientes: 0,
};

const numero = new Intl.NumberFormat("es-MX");

const moneda = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 2,
});

export default function Dashboard() {
  const [indicadores, setIndicadores] = useState(iniciales);
  const [productosBajos, setProductosBajos] = useState<ProductoStock[]>([]);
  const [productosAgotados, setProductosAgotados] = useState<ProductoStock[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const [sucursalesFinanzas, setSucursalesFinanzas] = useState<SucursalOption[]>([]);
  const [sucursalFinanzas, setSucursalFinanzas] = useState("todas");
  const [movimientosRecientes, setMovimientosRecientes] = useState<MovimientoRecientes[]>([]);
  const [cargandoMovimientos, setCargandoMovimientos] = useState(false);
  const [errorMovimientos, setErrorMovimientos] = useState(false);
  const [mesFinanzas, setMesFinanzas] = useState(() => {
    const hoy = new Date();
    return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`;
  });

  const [resumenFinanciero, setResumenFinanciero] = useState<ResumenFinanciero>({
    ventas: 0,
    ganancia: 0,
    gastos: 0,
  });

  const [cargandoFinanzas, setCargandoFinanzas] = useState(true);
  const [errorFinanzas, setErrorFinanzas] = useState(false);

  const [historialFinanciero, setHistorialFinanciero] = useState<MesFinanciero[]>([]);

  const [operaciones, setOperaciones] = useState<OperacionesPendientes>({
    pedidos: 0,
    traspasos: 0,
    traspasosConDiferencia: 0,
  });

  const [cargandoHistorial, setCargandoHistorial] = useState(true);
  const [cargandoOperaciones, setCargandoOperaciones] = useState(true);
  const [errorHistorial, setErrorHistorial] = useState(false);
  const [cargandoValorInventario, setCargandoValorInventario] = useState(true);
  const [errorValorInventario, setErrorValorInventario] = useState(false);
  const [comprasRecientes, setComprasRecientes] = useState<CompraReciente[]>([]);
  const [cargandoCompras, setCargandoCompras] = useState(true);
  const [errorCompras, setErrorCompras] = useState(false);
  const [resumenStock, setResumenStock] = useState<ResumenStock>({
    enStock: 0,
    stockBajo: 0,
    agotados: 0,
  })
  const [valorInventario, setValorInventario] = useState<ResumenValorInventario>({
    valor_total: 0,
    productos_valuados: 0,
    productos_sin_costo: 0,
    existencias_sin_valor: 0,
  });

  type PeriodoHistorial =
    | "6"
    | "12"
    | "anio"
    | "personalizado";

  const [periodoHistorial, setPeriodoHistorial] =
    useState<PeriodoHistorial>("6");

  const [fechaInicioHistorial, setFechaInicioHistorial] =
    useState(() => {
      const [anio, mes] = mesFinanzas.split("-").map(Number);
      const fecha = new Date(anio, mes - 1 - 5, 1);

      return `${fecha.getFullYear()}-${String(
        fecha.getMonth() + 1
      ).padStart(2, "0")}`;
    });

  const [fechaFinHistorial, setFechaFinHistorial] =
    useState(mesFinanzas);

  const navigate = useNavigate();

  const cargarDashboard = useCallback(async () => {
    setCargando(true);
    setError(false);

    try {
      const [productosResult, stockResult, sucursalesResult, listasResult] = await Promise.all([
        supabase
          .from("productos")
          .select("id", { count: "exact", head: true })
          .eq("activo", true),

        supabase
          .from("stock_bodega")
          .select("id, nombre, codigo_barras, unidad_stock, stock_actual, stock_minimo, activo")
          .eq("activo", true),

        supabase
          .from("sucursales")
          .select("id", { count: "exact", head: true })
          .neq("id", 1)
          .eq("activo", true),

        supabase
          .from("listas")
          .select("id", { count: "exact", head: true })
          .eq("estado", "pendiente"),
      ]);

      const resultados = [
        productosResult,
        stockResult,
        sucursalesResult,
        listasResult,
      ];

      const fallo = resultados.find((resultado) => resultado.error);

      if (fallo?.error) {
        throw fallo.error;
      }

      const inventario = stockResult.data ?? [];

      const agotados = inventario
        .filter((producto) => Number(producto.stock_actual) <= 0)
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

      const bajos = inventario
        .filter(
          (producto) =>
            Number(producto.stock_actual) > 0 &&
            producto.stock_minimo !== null &&
            Number(producto.stock_minimo) > 0 &&
            Number(producto.stock_actual) <= Number(producto.stock_minimo)
        )
        .sort(
          (a, b) => Number(a.stock_actual) - Number(b.stock_actual)
        );

      const enStock = inventario.filter(
        (producto) =>
          Number(producto.stock_actual) > 0 &&
          (
            producto.stock_minimo === null ||
            Number(producto.stock_minimo) <= 0 ||
            Number(producto.stock_actual) > Number(producto.stock_minimo)
          )
      );

      setResumenStock({
        enStock: enStock.length,
        stockBajo: bajos.length,
        agotados: agotados.length,
      });


      setIndicadores({
        productosActivos: productosResult.count ?? 0,
        productosStockBajo: bajos.length,
        sucursalesActivas: sucursalesResult.count ?? 0,
        listasPendientes: listasResult.count ?? 0,
      });
      setProductosBajos(bajos.slice(0, 10));
      setProductosAgotados(agotados.slice(0, 10));
    } catch (err) {
      console.error("Error al cargar el dashboard:", err);
      setError(true);
      toast.error("No se pudo actualizar el dashboard.");
    } finally {
      setCargando(false);
    }
  }, []);

  const cargarValorInventario = useCallback(async () => {
    setCargandoValorInventario(true);
    setErrorValorInventario(false);
    try {
      const { data, error } = await supabase
        .from("resumen_valor_inventario")
        .select("*")
        .single();

      if (error) throw error;

      setValorInventario({
        valor_total: Number(data.valor_total ?? 0),
        productos_valuados: Number(data.productos_valuados ?? 0),
        productos_sin_costo: Number(data.productos_sin_costo ?? 0),
        existencias_sin_valor: Number(data.existencias_sin_valor ?? 0),
      });
    } catch (err) {
      console.error("Error al cargar el valor de inventario:", err);
      setErrorValorInventario(true);
      toast.error("No se pudo cargar el valor de inventario.");
    } finally {
      setCargandoValorInventario(false);
    }
  }, [])

  const cargarSucursalesFinanzas = useCallback(async () => {
    const { data, error } = await supabase
      .from("sucursales")
      .select("id, nombre")
      .neq("id", 1)
      .eq("activo", true)
      .order("nombre");

    if (error) {
      console.error("Error al cargar sucursales:", error);
      toast.error("No se pudieron cargar las sucursales.");
      return;
    }
    setSucursalesFinanzas(data ?? []);
  }, []);

  const cargarFinanzas = useCallback(async () => {
    setCargandoFinanzas(true);
    setErrorFinanzas(false);

    try {
      const [anioTexto, mesTexto] = mesFinanzas.split("-");
      const anio = Number(anioTexto);
      const mes = Number(mesTexto);

      const inicioMes = `${mesFinanzas}-01`;
      const siguienteMes = new Date(anio, mes, 1);
      const finMes = [
        siguienteMes.getFullYear(),
        String(siguienteMes.getMonth() + 1).padStart(2, "0"),
        "01",
      ].join("-");

      let consultaGanancias = supabase
        .from("ganancias_mensuales")
        .select("ventas_totales, ganancia, sucursal_id, origen")
        .eq("anio", anio)
        .eq("mes", mes);

      let consultaGastos = supabase
        .from("gastos_sucursal")
        .select("importe")
        .gte("fecha", inicioMes)
        .lt("fecha", finMes);

      if (sucursalFinanzas === "tianguis") {
        consultaGanancias = consultaGanancias.eq("origen", "tianguis");
      } else if (sucursalFinanzas !== "todas") {
        const idSucursal = Number(sucursalFinanzas);

        consultaGanancias = consultaGanancias
          .eq("sucursal_id", idSucursal)
          .eq("origen", "sucursal");

        consultaGastos = consultaGastos.eq("sucursal_id", idSucursal);
      } else {

        consultaGanancias = consultaGanancias.or(
          "sucursal_id.neq.1,sucursal_id.is.null"
        );

        consultaGastos = consultaGastos.neq("sucursal_id", 1);
      }
      const [gananciasResult, gastosResult] = await Promise.all([
        consultaGanancias,
        consultaGastos
      ]);
      if (gananciasResult.error) throw gananciasResult.error;
      if (gastosResult.error) throw gastosResult.error;

      const resumen = (gananciasResult.data ?? []).reduce(
        (total, registro) => ({
          ventas: total.ventas + Number(registro.ventas_totales ?? 0),
          ganancia: total.ganancia + Number(registro.ganancia ?? 0),
          gastos: total.gastos,
        }),
        { ventas: 0, ganancia: 0, gastos: 0 }
      );
      resumen.gastos =
        sucursalFinanzas === "tianguis"
          ? 0
          : (gastosResult.data ?? []).reduce(
              (total, gasto) => total + Number(gasto.importe ?? 0),
              0
            );
      setResumenFinanciero(resumen);
    } catch (err) {
      console.error("Error al cargar finanzas:", err);
      setErrorFinanzas(true);
      toast.error("No se pudo cargar el resumen financiero");
    } finally {
      setCargandoFinanzas(false);
    }
  }, [mesFinanzas, sucursalFinanzas])


  const cargarHistorialFinanciero = useCallback(async () => {
    setCargandoHistorial(true);
    setErrorHistorial(false);

    try {
      const [anioSeleccionado, mesSeleccionado] = mesFinanzas
        .split("-")
        .map(Number);

      let fechaInicio: Date;
      let fechaFin: Date;

      if (periodoHistorial === "personalizado") {
        const [anioInicio, mesInicio] = fechaInicioHistorial
          .split("-")
          .map(Number);

        const [anioFin, mesFin] = fechaFinHistorial
          .split("-")
          .map(Number);

        fechaInicio = new Date(anioInicio, mesInicio - 1, 1);
        fechaFin = new Date(anioFin, mesFin, 1);

        if (fechaInicio >= fechaFin) {
          throw new Error(
            "El periodo inicial debe ser anterior al periodo final."
          );
        }
      } else if (periodoHistorial === "anio") {
        fechaInicio = new Date(anioSeleccionado, 0, 1);
        fechaFin = new Date(anioSeleccionado, mesSeleccionado, 1);
      } else {
        const cantidadMeses = Number(periodoHistorial);

        fechaInicio = new Date(
          anioSeleccionado,
          mesSeleccionado - cantidadMeses,
          1
        );

        fechaFin = new Date(
          anioSeleccionado,
          mesSeleccionado,
          1
        );
      }

      const meses: {
        clave: string;
        etiqueta: string;
        anio: number;
        mes: number;
      }[] = [];

      const fechaActual = new Date(
        fechaInicio.getFullYear(),
        fechaInicio.getMonth(),
        1
      );

      while (fechaActual < fechaFin) {
        const anio = fechaActual.getFullYear();
        const mes = fechaActual.getMonth() + 1;

        const clave = `${anio}-${String(mes).padStart(2, "0")}`;

        meses.push({
          clave,
          etiqueta: new Intl.DateTimeFormat("es-MX", {
            month: "short",
            year:
              fechaInicio.getFullYear() !==
                new Date(fechaFin.getFullYear(), fechaFin.getMonth() - 1, 1)
                  .getFullYear()
                ? "2-digit"
                : undefined,
          }).format(fechaActual),
          anio,
          mes,
        });

        fechaActual.setMonth(fechaActual.getMonth() + 1);
      }

      const fechaInicioConsulta = `${meses[0].clave}-01`;

      const fechaFinConsulta = [
        fechaFin.getFullYear(),
        String(fechaFin.getMonth() + 1).padStart(2, "0"),
        "01",
      ].join("-");

      const anioInicio = meses[0].anio;
      const anioFin = meses[meses.length - 1].anio;

      let consultaGanancias = supabase
        .from("ganancias_mensuales")
        .select("anio, mes, ventas_totales, ganancia, sucursal_id, origen")
        .gte("anio", anioInicio)
        .lte("anio", anioFin);

      let consultaGastos = supabase
        .from("gastos_sucursal")
        .select("fecha, importe")
        .gte("fecha", fechaInicioConsulta)
        .lt("fecha", fechaFinConsulta);

      if (sucursalFinanzas === "tianguis") {
        consultaGanancias = consultaGanancias.eq("origen", "tianguis");
      } else if (sucursalFinanzas !== "todas") {
        const idSucursal = Number(sucursalFinanzas);

        consultaGanancias = consultaGanancias
          .eq("sucursal_id", idSucursal)
          .eq("origen", "sucursal");

        consultaGastos = consultaGastos.eq("sucursal_id", idSucursal);
      } else {
        consultaGanancias = consultaGanancias.or(
          "sucursal_id.neq.1,sucursal_id.is.null"
        );

        consultaGastos = consultaGastos.neq("sucursal_id", 1);
      }

      const [gananciasResult, gastosResult] = await Promise.all([
        consultaGanancias,
        consultaGastos,
      ]);

      if (gananciasResult.error) throw gananciasResult.error;
      if (gastosResult.error) throw gastosResult.error;

      const resultado = meses.map((mes) => {
        const gananciasMes = (gananciasResult.data ?? []).filter(
          (registro) =>
            registro.anio === mes.anio &&
            registro.mes === mes.mes
        );

        const gastosMes = (gastosResult.data ?? []).filter(
          (gasto) => gasto.fecha.startsWith(mes.clave)
        );

        return {
          clave: mes.clave,
          etiqueta: mes.etiqueta.replace(".", ""),
          ventas: gananciasMes.reduce(
            (total, registro) =>
              total + Number(registro.ventas_totales ?? 0),
            0
          ),
          ganancia: gananciasMes.reduce(
            (total, registro) =>
              total + Number(registro.ganancia ?? 0),
            0
          ),
          gastos:
            sucursalFinanzas === "tianguis"
              ? 0
              : gastosMes.reduce(
                  (total, gasto) => total + Number(gasto.importe ?? 0),
                  0
                ),
        };
      });

      setHistorialFinanciero(resultado);
    } catch (err) {
      console.error("Error al cargar historial financiero:", err);
      toast.error("No se pudo cargar la gráfica financiera.");
      setErrorHistorial(true);
    } finally {
      setCargandoHistorial(false);
    }
  }, [
    mesFinanzas,
    sucursalFinanzas,
    periodoHistorial,
    fechaInicioHistorial,
    fechaFinHistorial,
  ]);

  const cargarOperaciones = useCallback(async () => {
    setCargandoOperaciones(true);

    try {
      const [
        pedidosResult,
        traspasosResult,
        diferenciasResult,
      ] = await Promise.all([
        supabase
          .from("pedidos_bodega")
          .select("id", { count: "exact", head: true })
          .in("estado", ["pendiente", "surtiendo"]),

        supabase
          .from("traspasos_sucursal")
          .select("id", { count: "exact", head: true })
          .eq("estado", "enviado"),

        supabase
          .from("traspasos_sucursal")
          .select("id", { count: "exact", head: true })
          .eq("estado", "recibido_con_diferencia"),
      ]);

      const fallo = [
        pedidosResult,
        traspasosResult,
        diferenciasResult,
      ].find((resultado) => resultado.error);

      if (fallo?.error) throw fallo.error;

      setOperaciones({
        pedidos: pedidosResult.count ?? 0,
        traspasos: traspasosResult.count ?? 0,
        traspasosConDiferencia: diferenciasResult.count ?? 0,
      });
    } catch (err) {
      console.error("Error al cargar operaciones:", err);
      toast.error("No se pudieron cargar las operaciones pendientes.");
    } finally {
      setCargandoOperaciones(false);
    }
  }, []);

  const cargarComprasRecientes = useCallback(async () => {
    setCargandoCompras(true);
    setErrorCompras(false);

    try {
      const { data, error } = await supabase
        .from("compras")
        .select(`
          id,
          folio,
          created_at,
          total,
          proveedor:proveedores (
            nombre
          ),
          detalle_compra (
            id
          )  
        `)
        .order("created_at", { ascending: false })
        .limit(5);

      if (error) throw error;
      setComprasRecientes((data ?? []) as unknown as CompraReciente[]);
    } catch (err) {
      console.error("Error al cargar las compras recientes:", err);
      setErrorCompras(true);
      toast.error("No se pudieron cargar las compras recientes.");
    } finally {
      setCargandoCompras(false);
    }
  }, []);

  const cargarMovimientosRecientes = useCallback(async () => {
    setCargandoMovimientos(true);
    setErrorMovimientos(false);

    try {
      const { data, error } = await supabase
        .from("movimientos_inventario")
        .select(`
          id,
          tipo,
          origen,
          cantidad,
          created_at,
          observaciones,
          signo_ajuste,
          producto:productos (
            nombre,
            codigo_barras,
            unidad_stock
          ),
          usuario:usuarios (
            nombre
          )  
        `)
        .order("created_at", { ascending: false })
        .limit(5);

      if (error) throw error;

      setMovimientosRecientes((data ?? []) as unknown as MovimientoRecientes[]);
    } catch (error) {
      console.error("Error al cargar los movimientos recientes:", error);
      setErrorMovimientos(true);
    } finally {
      setCargandoMovimientos(false);
    }
  }, []);

  useEffect(() => {
    void cargarDashboard();
  }, [cargarDashboard]);

  useEffect(() => {
    void cargarSucursalesFinanzas();
  }, [cargarSucursalesFinanzas]);

  useEffect(() => {
    void cargarFinanzas();
  }, [cargarFinanzas]);

  useEffect(() => {
    void cargarHistorialFinanciero();
  }, [cargarHistorialFinanciero]);

  useEffect(() => {
    void cargarOperaciones();
  }, [cargarOperaciones]);

  useEffect(() => {
    void cargarValorInventario();
  }, [cargarValorInventario]);

  useEffect(() => {
    void cargarComprasRecientes();
  }, [cargarComprasRecientes]);

  useEffect(() => {
    void cargarMovimientosRecientes();
  }, [cargarMovimientosRecientes])

  const fechaActual = new Intl.DateTimeFormat("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const tarjetas = [
    {
      titulo: "Productos activos",
      valor: indicadores.productosActivos,
      descripcion: "Productos en el catálogo",
      icono: Package,
      color: "blue",
      fondo: "bg-blue-50",
      texto: "text-blue-600",
      borde: "hover:border-blue-200",
      ruta: "/productos"
    },
    {
      titulo: "Stock bajo",
      valor: indicadores.productosStockBajo,
      descripcion: "Necesita revisión",
      icono: AlertTriangle,
      color: "rose",
      fondo: "bg-rose-50",
      texto: "text-rose-600",
      borde: "hover:border-rose-200",
      ruta: "/inventario"
    },
    {
      titulo: "Sucursales activas",
      valor: indicadores.sucursalesActivas,
      descripcion: "Puntos de venta activos",
      icono: Store,
      color: "emerald",
      fondo: "bg-emerald-50",
      texto: "text-emerald-600",
      borde: "hover:border-emerald-200",
      ruta: "/administracion"
    },
    {
      titulo: "Listas pendientes",
      valor: indicadores.listasPendientes,
      descripcion: "Esperando atención",
      icono: ClipboardList,
      color: "violet",
      fondo: "bg-violet-50",
      texto: "text-violet-600",
      borde: "hover:border-violet-200",
      ruta: "/listas"
    },
  ];

  const obtenerEstiloMovimiento = (tipo: string, signo: number) => {
    const tipoNormalizado = tipo.toLocaleLowerCase();

    if (tipoNormalizado.includes("entrada")) {
      return {
        etiqueta: "Entrada",
        icono: CirclePlus,
        color: "text-emerald-600",
        fondo: "bg-emerald-50",
      };
    }
    if (tipoNormalizado.includes("salida")) {
      return {
        etiqueta: "Salida",
        icono: CircleMinus,
        color: "text-rose-600",
        fondo: "bg-rose-50",
      };
    }

    if (tipoNormalizado.includes("ajuste") && signo === -1) {
      return {
        etiqueta: "Ajuste salida",
        icono: ArrowLeftRight,
        color: "text-amber-600",
        fondo: "bg-amber-50",
      };
    }

    return {
      etiqueta: "Ajuste Entrada",
      icono: ArrowLeftRight,
      color: "text-amber-600",
      fondo: "bg-amber-50",
    };
  }

  const alertas = [
    {
      id: "agotados",
      titulo: "Productos agotados",
      descripcion: "Productos que necesitan reposición en bodega.",
      cantidad: resumenStock.agotados,
      color: "rose",
      ruta: "/inventario",
      icono: Package2,
    },
    {
      id: "stock-bajo",
      titulo: "Productos con stock bajo",
      descripcion: "Existencias iguales o inferiores al mínimo.",
      cantidad: resumenStock.stockBajo,
      color: "amber",
      ruta: "/inventario",
      icono: Package,
    },
    {
      id: "listas",
      titulo: "Listas pendientes",
      descripcion: "Solicitudes de sucursales que esperan atención.",
      cantidad: indicadores.listasPendientes,
      color: "violet",
      ruta: "/listas",
      icono: ClipboardList,
    },
    {
      id: "pedidos",
      titulo: "Pedidos por surtir",
      descripcion: "Pedidos pendientes o que están en proceso.",
      cantidad: operaciones.pedidos,
      color: "blue",
      ruta: "/pedidos-bodega",
      icono: ClipboardCheck,
    },
    {
      id: "traspasos",
      titulo: "Traspasos por recibir",
      descripcion: "Envíos que todavía no han sido recibidos.",
      cantidad: operaciones.traspasos,
      color: "indigo",
      ruta: "/listas",
      icono: ArrowLeftRight,
    },
  ].filter((alerta) => alerta.cantidad > 0);

  const totalAlertas = alertas.reduce(
    (total, alerta) => total + alerta.cantidad,
    0
  );

  const formatearFechaMovimiento = (fecha: string) =>
    new Intl.DateTimeFormat("es-MX", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(fecha));

  const actualizando =
    cargando ||
    cargandoFinanzas ||
    cargandoHistorial ||
    cargandoOperaciones ||
    cargandoValorInventario ||
    cargandoCompras ||
    cargandoMovimientos;

  const actualizarTodo = () => {
    void cargarDashboard();
    void cargarFinanzas();
    void cargarHistorialFinanciero();
    void cargarOperaciones();
    void cargarSucursalesFinanzas();
    void cargarValorInventario();
    void cargarComprasRecientes();
    void cargarMovimientosRecientes();
  };

  const totalProductosStock =
    resumenStock.enStock +
    resumenStock.stockBajo +
    resumenStock.agotados;

  const porcentajeStock = (cantidad: number) =>
    totalProductosStock > 0
      ? (cantidad / totalProductosStock) * 100
      : 0;

  const porcentajeEnStock = porcentajeStock(resumenStock.enStock);
  const porcentajeBajo = porcentajeStock(resumenStock.stockBajo);
  const porcentajeAgotado = porcentajeStock(resumenStock.agotados);

  const graficaPastel =
    totalProductosStock > 0
      ? `conic-gradient(
        #10b981 0% ${porcentajeEnStock}%,
        #fbbf24 ${porcentajeEnStock}% ${porcentajeEnStock + porcentajeBajo}%,
        #f43f5e ${porcentajeEnStock + porcentajeBajo}% 100%
      )`
      : "#e2e8f0";

  const maximoGrafica = Math.max(
    1,
    ...historialFinanciero.flatMap((mes) => [
      mes.ventas,
      mes.ganancia,
      mes.gastos,
    ])
  );
  return (
    <div className="min-h-screen bg-[#f5f7fb] px-4 py-5 md:px-7 md:py-7">
      <div className="mx-auto max-w-[1600px] space-y-8">

        {/* ENCABEZADO */}
        <header className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
          <div className="absolute right-0 top-0 h-40 w-64 rounded-full bg-blue-50/80 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-6 p-6 md:flex-row md:items-center md:p-8">
            <div>
              <div className="mb-3 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-blue-600" />
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">
                  Panel de administración
                </p>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                Gestión de bodega
              </h1>

              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
                Consulta el estado de tu inventario, revisa los indicadores
                del negocio y supervisa las operaciones de bodega.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm">
                  <CalendarDays size={19} />
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-400">
                    Fecha actual
                  </p>
                  <p className="text-sm font-semibold capitalize text-slate-700">
                    {fechaActual}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={actualizarTodo}
                disabled={actualizando}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw
                  size={16}
                  className={actualizando ? "animate-spin" : ""}
                />
                {actualizando ? "Actualizando..." : "Actualizar"}
              </button>
            </div>
          </div>
        </header>

        {/* RESUMEN GENERAL */}
        <section>
          <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                Resumen general
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Indicadores principales de tu negocio
              </p>
            </div>

            <span className="hidden rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500 sm:inline-flex">
              Información general
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {tarjetas.map((tarjeta, index) => {
              const Icono = tarjeta.icono;

              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => navigate(tarjeta.ruta)}
                  className={`group relative cursor-pointer overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg ${tarjeta.borde}`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-500">
                        {tarjeta.titulo}
                      </p>

                      <div className="mt-3">
                        <span className="text-3xl font-bold tracking-tight text-slate-900">
                          {cargando ? "—" : tarjeta.valor}
                        </span>
                      </div>

                      <p className="mt-2 text-xs text-slate-400">
                        {tarjeta.descripcion}
                      </p>
                    </div>

                    <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tarjeta.fondo} ${tarjeta.texto} transition-transform duration-200 group-hover:scale-110`}>
                      <Icono size={22} />
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-xs font-semibold text-slate-400 transition-colors group-hover:text-blue-600">
                      Ver detalles
                    </span>

                    <ChevronRight
                      size={16}
                      className="text-slate-300 transition-all group-hover:translate-x-1 group-hover:text-blue-600"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section
          onClick={() => navigate("/ganancias-mensuales")}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              navigate("/ganancias-mensuales");
            }
          }}
          role="link"
          tabIndex={0}
          className="group cursor-pointer overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center md:px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Boxes size={22} />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">
                  Valor de inventario
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Estimación del costo de las existencias actuales en bodega
                </p>
              </div>
            </div>

            <span className="w-fit rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
              Costo de adquisición
            </span>
          </div>

          <div className="p-6 md:p-7">
            {cargandoValorInventario ? (
              <div className="space-y-3">
                <div className="h-9 w-52 animate-pulse rounded-lg bg-slate-100" />
                <div className="h-4 w-40 animate-pulse rounded bg-slate-100" />
              </div>
            ) : errorValorInventario ? (
              <div className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
                <p>No se pudo consultar el valor de inventario.</p>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    void cargarValorInventario();
                  }}
                  className="mt-2 cursor-pointer font-semibold underline"
                >
                  Reintentar
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_2fr] lg:items-center">
                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      Valor calculado de existencias
                    </p>
                    <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
                      {moneda.format(valorInventario.valor_total)}
                    </p>
                    <p className="mt-2 text-xs text-slate-400">
                      {numero.format(valorInventario.productos_valuados)} productos con costo conocido
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
                      <p className="text-xs font-semibold text-emerald-700">
                        Productos valuados
                      </p>
                      <p className="mt-3 text-2xl font-bold text-slate-900">
                        {numero.format(valorInventario.productos_valuados)}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
                      <p className="text-xs font-semibold text-amber-700">
                        Productos sin costo
                      </p>
                      <p className="mt-3 text-2xl font-bold text-slate-900">
                        {numero.format(valorInventario.productos_sin_costo)}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-4">
                      <p className="text-xs font-semibold text-rose-700">
                        Existencias sin valorar
                      </p>
                      <p className="mt-3 text-2xl font-bold text-slate-900">
                        {numero.format(valorInventario.existencias_sin_valor)}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-400">
                  El cálculo utiliza los costos registrados en las compras y las
                  existencias actuales. Los productos sin costo conocido no se
                  incluyen en el valor total.
                </p>
              </>
            )}
          </div>
        </section>

        <section>
          <div className="mb-5">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Estado del inventario
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Consulta las existencias y detecta productos que necesitan reposición.
            </p>
          </div>

          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">

            <div
              onClick={() => navigate("/inventario")}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate("/inventario");
                }
              }}
              role="link"
              tabIndex={0}
              className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-900">
                      Productos que requieren atención
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Existencias iguales o inferiores al mínimo
                    </p>
                  </div>
                </div>
                <div className="flex justify-between items-center gap-1">
                  <span className="w-fit rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700">
                    {cargando
                      ? "Cargando..."
                      : `${indicadores.productosStockBajo} productos`}
                  </span>
                  <ChevronRight
                    size={18}
                    className="text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-rose-600"
                  />
                </div>
              </div>

              {cargando ? (
                <div className="space-y-4 p-5">
                  {[1, 2, 3].map((fila) => (
                    <div key={fila} className="h-12 animate-pulse rounded-lg bg-slate-100" />
                  ))}
                </div>
              ) : productosBajos.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <Package size={26} />
                  </div>
                  <h3 className="mt-4 font-semibold text-slate-800">
                    Todo en orden
                  </h3>
                  <p className="mt-1 max-w-sm text-sm text-slate-500">
                    No hay productos con stock bajo entre los que tienen un mínimo configurado mayor que cero.
                  </p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-140 text-left text-sm">
                      <thead>
                        <tr className="bg-slate-50/80 text-xs uppercase tracking-wider text-slate-400">
                          <th className="px-5 py-3 font-semibold">Producto</th>
                          <th className="px-4 py-3 font-semibold">Código</th>
                          <th className="px-4 py-3 text-right font-semibold">Actual</th>
                          <th className="px-5 py-3 text-right font-semibold">Mínimo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {productosBajos.map((producto) => (
                          <tr
                            key={producto.id}
                            className="transition hover:bg-slate-50/80"
                          >
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                                  <Package size={17} />
                                </div>
                                <span className="max-w-55 truncate font-semibold text-slate-800">
                                  {producto.nombre}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-xs text-slate-500">
                              {producto.codigo_barras || "-"}
                            </td>
                            <td className="px-4 py-4 text-right">
                              <span className="font-bold text-rose-600">
                                {numero.format(Number(producto.stock_actual))}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-right font-medium text-slate-600">
                              {numero.format(Number(producto.stock_minimo))}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
                    <p className="text-xs text-slate-400">
                      Mostrando hasta 10 productos
                    </p>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                      Ordenados por existencias
                      <ArrowDownRight size={14} />
                    </span>
                  </div>
                </>
              )}
            </div>

            <div
              onClick={() => navigate("/inventario")}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate("/inventario");
                }
              }}
              className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <div className="rounded-xl bg-rose-50 p-2 text-rose-600">
                      <AlertTriangle size={20} />
                    </div>
                    <h3 className="font-semibold text-slate-900">
                      Productos agotados
                    </h3>
                  </div>
                  <p className="text-sm text-slate-500">
                    Productos que necesitan reposición en bodega
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-rose-50 px-3 py-1 text-sm font-semibold text-rose-700">
                    {resumenStock.agotados}
                  </span>
                  <ChevronRight
                    size={18}
                    className="text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-rose-600"
                  />
                </div>
              </div>

              {productosAgotados.length > 0 ? (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-150 text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                          <th className="pb-3 pr-4 font-medium">Producto</th>
                          <th className="pb-3 pr-4 font-medium">Código</th>
                          <th className="pb-3 pr-4 font-medium">Unidad</th>
                          <th className="pb-3 pr-4 text-right font-medium">Existencia</th>
                          <th className="pb-3 text-right font-medium">Stock mínimo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {productosAgotados.map((producto) => (
                          <tr key={producto.id} className="transition-colors group-hover:bg-rose-50/20">
                            <td className="py-3 pr-4 font-medium text-slate-800">
                              {producto.nombre}
                            </td>
                            <td className="py-3 pr-4 text-slate-500">
                              {producto.codigo_barras || "—"}
                            </td>
                            <td className="py-3 pr-4 text-slate-500">
                              {producto.unidad_stock || "—"}
                            </td>
                            <td className="py-3 pr-4 text-right font-semibold text-rose-600">
                              {Number(producto.stock_actual).toLocaleString("es-MX")}
                            </td>
                            <td className="py-3 text-right text-slate-600">
                              {producto.stock_minimo === null
                                ? "—"
                                : Number(producto.stock_minimo).toLocaleString("es-MX")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {resumenStock.agotados > productosAgotados.length && (
                    <p className="mt-4 text-xs text-slate-500">
                      Mostrando {productosAgotados.length} de {resumenStock.agotados} productos agotados.
                    </p>
                  )}
                </>
              ) : (
                <div className="rounded-xl bg-emerald-50 px-4 py-8 text-center">
                  <Package size={28} className="mx-auto mb-2 text-emerald-600" />
                  <p className="font-medium text-emerald-800">
                    ¡Todo en existencia!
                  </p>
                  <p className="mt-1 text-sm text-emerald-700">
                    No hay productos agotados en bodega.
                  </p>
                </div>
              )}

              <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-4 text-sm font-medium text-rose-600">
                <span>Ir al inventario</span>
                <ArrowUpRight size={16} />
              </div>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">

          <div
            onClick={() => navigate("/inventario")}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                navigate("/inventario");
              }
            }}
            role="link"
            tabIndex={0}
            className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">
                    Distribución del inventario
                  </h2>
                  <span className="rounded-md bg-blue-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-600">
                    Bodega
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  Productos según sus existencias en bodega.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                  {cargando
                    ? "Calculando..."
                    : `${numero.format(totalProductosStock)} productos`}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-400 transition-colors group-hover:bg-blue-50 group-hover:text-blue-600">
                  <ArrowUpRight size={17} />
                </div>
              </div>
            </div>

            {cargando ? (
              <div className="mt-8 space-y-5">
                <div className="mx-auto h-48 w-48 animate-pulse rounded-full bg-slate-100" />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[1, 2, 3].map((fila) => (
                    <div
                      key={fila}
                      className="h-24 animate-pulse rounded-xl bg-slate-100"
                    />
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="mt-8 flex justify-center">
                  <div className="relative h-56 w-56">
                    <div
                      className="h-full w-full rounded-full shadow-inner"
                      style={{
                        background: graficaPastel,
                      }}
                    />

                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white shadow-md">
                        <span className="text-2xl font-bold tracking-tight text-slate-900">
                          {numero.format(totalProductosStock)}
                        </span>
                        <span className="mt-0.5 text-xs font-medium text-slate-400">
                          Productos
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-8 grid grid-cols-1 gap-3 border-t border-slate-100 pt-6 sm:grid-cols-3">
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4 transition-colors group-hover:bg-emerald-50">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                      <span className="text-xs font-semibold text-emerald-700">
                        En existencia
                      </span>
                    </div>
                    <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                      {numero.format(resumenStock.enStock)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {porcentajeEnStock.toFixed(1)}% del inventario
                    </p>
                  </div>

                  <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4 transition-colors group-hover:bg-amber-50">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                      <span className="text-xs font-semibold text-amber-700">
                        Stock bajo
                      </span>
                    </div>
                    <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                      {numero.format(resumenStock.stockBajo)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {porcentajeBajo.toFixed(1)}% del inventario
                    </p>
                  </div>

                  <div className="rounded-xl border border-rose-100 bg-rose-50/50 p-4 transition-colors group-hover:bg-rose-50">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                      <span className="text-xs font-semibold text-rose-700">
                        Agotados
                      </span>
                    </div>
                    <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
                      {numero.format(resumenStock.agotados)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {porcentajeAgotado.toFixed(1)}% del inventario
                    </p>
                  </div>
                </div>

                {totalProductosStock === 0 && (
                  <p className="mt-5 text-center text-sm text-slate-400">
                    No hay productos activos para mostrar.
                  </p>
                )}
              </>
            )}
          </div>


          {/* RESUMEN FINANCIERO */}

          <div
            onClick={() => navigate("/ganancias-mensuales")}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                navigate("/ganancias-mensuales");
              }
            }}
            role="link"
            tabIndex={0}
            className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600 transition-colors group-hover:bg-violet-100">
                  <ChartNoAxesCombined size={21} />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900">
                    Resumen financiero
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Indicadores registrados
                  </p>
                </div>
              </div>

              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-400 transition-colors group-hover:bg-violet-50 group-hover:text-violet-600">
                <ArrowUpRight size={17} />
              </div>
            </div>

            <div
              className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2"
              onClick={(event) => event.stopPropagation()}
              onKeyDown={(event) => event.stopPropagation()}
            >
              <label className="text-xs font-semibold text-slate-500">
                Mes
                <input
                  type="month"
                  value={mesFinanzas}
                  onChange={(e) => setMesFinanzas(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                />
              </label>

              <label className="text-xs font-semibold text-slate-500">
                Sucursal
                <select
                  value={sucursalFinanzas}
                  onChange={(e) => setSucursalFinanzas(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                >
                  <option value="todas">Todas las sucursales y Tianguis</option>
                  {sucursalesFinanzas.map((sucursal) => (
                    <option key={sucursal.id} value={String(sucursal.id)}>
                      {sucursal.nombre}
                    </option>
                  ))}
                  <option value="tianguis">Tianguis</option>
                </select>
              </label>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 transition-colors group-hover:bg-blue-50">
                <p className="text-xs font-semibold text-blue-700">
                  Ventas registradas
                </p>
                <p className="mt-3 text-xl font-bold tracking-tight text-slate-900">
                  {cargandoFinanzas
                    ? "Cargando..."
                    : moneda.format(resumenFinanciero.ventas)}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4 transition-colors group-hover:bg-emerald-50">
                <p className="text-xs font-semibold text-emerald-700">
                  Ganancia registrada
                </p>
                <p className="mt-3 text-xl font-bold tracking-tight text-slate-900">
                  {cargandoFinanzas
                    ? "Cargando..."
                    : moneda.format(resumenFinanciero.ganancia)}
                </p>
              </div>

              <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-4 transition-colors group-hover:bg-rose-50">
                <p className="text-xs font-semibold text-rose-700">
                  Gastos registrados
                </p>
                <p className="mt-3 text-xl font-bold tracking-tight text-slate-900">
                  {cargandoFinanzas
                    ? "Cargando..."
                    : moneda.format(resumenFinanciero.gastos)}
                </p>
              </div>
            </div>

            {errorFinanzas && (
              <div
                className="mt-4 rounded-xl border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700"
                onClick={(event) => event.stopPropagation()}
              >
                No fue posible cargar los datos financieros.
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    void cargarFinanzas();
                  }}
                  className="ml-1 cursor-pointer font-semibold underline"
                >
                  Reintentar
                </button>
              </div>
            )}

            {!cargandoFinanzas && !errorFinanzas && (
              <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-400">
                Importes basados en los registros del periodo seleccionado.
                Las ganancias y los gastos se muestran por separado.
              </p>
            )}
          </div>

        </section>

        <section>
          <div className="mb-5">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Seguimiento operativo
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Alertas y pendientes que requieren atención.
            </p>
          </div>

          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">

            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center md:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                    <AlertTriangle size={21} />
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-900">
                      Alertas de inventario
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Situaciones que requieren atención
                    </p>
                  </div>
                </div>

                <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${totalAlertas > 0
                    ? "bg-amber-50 text-amber-700"
                    : "bg-emerald-50 text-emerald-700"
                  }`}>
                  {totalAlertas > 0
                    ? `${totalAlertas} pendientes`
                    : "Todo en orden"}
                </span>
              </div>

              {cargando || cargandoOperaciones ? (
                <div className="space-y-3 p-5">
                  {[1, 2, 3].map((fila) => (
                    <div key={fila} className="h-16 animate-pulse rounded-xl bg-slate-100" />
                  ))}
                </div>
              ) : alertas.length === 0 ? (
                <div className="flex flex-col items-center px-5 py-10 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <Package size={27} />
                  </div>
                  <h3 className="mt-4 font-semibold text-slate-800">
                    ¡Todo está bajo control!
                  </h3>
                  <p className="mt-1 max-w-sm text-sm text-slate-500">
                    No hay alertas pendientes en el inventario ni en las operaciones de bodega.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {alertas.map((alerta) => {
                    const colores: Record<string, string> = {
                      rose: "bg-rose-50 text-rose-600",
                      amber: "bg-amber-50 text-amber-600",
                      violet: "bg-violet-50 text-violet-600",
                      blue: "bg-blue-50 text-blue-600",
                      indigo: "bg-indigo-50 text-indigo-600",
                      orange: "bg-orange-50 text-orange-600",
                    };

                    return (
                      <div
                        key={alerta.id}
                        className={`flex items-center justify-between gap-4 px-5 py-4 transition ${alerta.ruta
                            ? "cursor-pointer hover:bg-slate-50"
                            : ""
                          }`}
                        onClick={() => {
                          if (alerta.ruta) {
                            navigate(alerta.ruta);
                          }
                        }}
                        role={alerta.ruta ? "link" : undefined}
                        tabIndex={alerta.ruta ? 0 : undefined}
                        onKeyDown={(event) => {
                          if (alerta.ruta && (event.key === "Enter" || event.key === " ")) {
                            event.preventDefault();
                            navigate(alerta.ruta);
                          }
                        }}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${colores[alerta.color]}`}>
                            <alerta.icono size={18} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-800">
                              {alerta.titulo}
                            </p>
                            <p className="mt-1 text-xs leading-5 text-slate-500">
                              {alerta.descripcion}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <span className={`rounded-lg px-3 py-1.5 text-sm font-bold ${colores[alerta.color]}`}>
                            {numero.format(alerta.cantidad)}
                          </span>
                          {alerta.ruta && (
                            <ChevronRight size={17} className="text-slate-300" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 md:px-6">
                <p className="text-xs text-slate-400">
                  Las alertas se actualizan al consultar el dashboard.
                </p>
              </div>
            </div>


            <div
              onClick={() => navigate("/administracion")}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate("/administracion");
                }
              }}
              role="link"
              tabIndex={0}
              className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 md:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-100">
                    <ClipboardList size={21} />
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-900">
                      Atención operativa
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Pendientes del sistema
                    </p>
                  </div>
                </div>

                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-slate-400 transition-colors group-hover:bg-blue-50 group-hover:text-blue-600">
                  <ArrowUpRight size={17} />
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-violet-100/80 bg-violet-50/40 p-4 transition-colors group-hover:bg-violet-50/70">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm">
                      <ClipboardList size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-700">
                        Listas pendientes
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Por atender
                      </p>
                    </div>
                  </div>
                  <span className="text-2xl font-bold tracking-tight text-slate-900">
                    {cargando ? "—" : numero.format(indicadores.listasPendientes)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-100/80 bg-emerald-50/40 p-4 transition-colors group-hover:bg-emerald-50/70">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-sm">
                      <Store size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-700">
                        Sucursales activas
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Registradas en el sistema
                      </p>
                    </div>
                  </div>
                  <span className="text-2xl font-bold tracking-tight text-slate-900">
                    {cargando ? "—" : numero.format(indicadores.sucursalesActivas)}
                  </span>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4">
                <p className="text-xs leading-5 text-slate-500">
                  Los indicadores reflejan los datos disponibles para tu usuario en Supabase.
                </p>

                <div className="mt-4 flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${error
                        ? "bg-rose-500"
                        : cargando
                          ? "animate-pulse bg-amber-400"
                          : "bg-emerald-500"
                      }`}
                  />
                  <span className="text-xs font-medium text-slate-500">
                    {error
                      ? "Error al cargar datos"
                      : cargando
                        ? "Actualizando información"
                        : "Consulta completada"}
                  </span>
                  <ChevronRight
                    size={15}
                    className="ml-auto text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-blue-600"
                  />
                </div>
              </div>
            </div>

          </div>
        </section>

        <section>
          <div className="mb-5">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Actividad reciente
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Últimas compras y movimientos registrados en el sistema.
            </p>
          </div>

          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">

            <section
              onClick={() => navigate("/compras/historial")}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate("/compras/historial");
                }
              }}
              role="link"
              tabIndex={0}
              className="group cursor-pointer overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <div className="flex items-center justify-between gap-4 border-b border-slate-100 p-5 md:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <ClipboardList size={21} />
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-900">
                      Compras recientes
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Últimas entradas registradas en bodega.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="hidden rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 sm:inline-flex">
                    {comprasRecientes.length} registros
                  </span>
                  <div className="rounded-lg bg-slate-50 p-2 text-slate-400 transition group-hover:bg-blue-50 group-hover:text-blue-600">
                    <ArrowUpRight size={18} />
                  </div>
                </div>
              </div>

              {cargandoCompras ? (
                <div className="space-y-3 p-5">
                  {[1, 2, 3].map((fila) => (
                    <div key={fila} className="h-16 animate-pulse rounded-xl bg-slate-100" />
                  ))}
                </div>
              ) : errorCompras ? (
                <div className="p-6 text-center">
                  <p className="text-sm text-rose-600">
                    No se pudieron cargar las compras recientes.
                  </p>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      void cargarComprasRecientes();
                    }}
                    className="mt-2 cursor-pointer text-sm font-semibold text-blue-600 underline hover:text-blue-700"
                  >
                    Reintentar
                  </button>
                </div>
              ) : comprasRecientes.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                    <Package size={26} />
                  </div>
                  <h3 className="mt-4 font-semibold text-slate-800">
                    Sin compras registradas
                  </h3>
                  <p className="mt-1 max-w-sm text-sm text-slate-500">
                    Cuando registres una compra, aparecerá aquí para que puedas consultar su información rápidamente.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {comprasRecientes.map((compra) => (
                    <div
                      key={compra.id}
                      className="flex items-center justify-between gap-4 px-5 py-4 transition-colors group-hover:bg-slate-50/30 md:px-6"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                          <Boxes size={19} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-bold text-slate-800">
                              {compra.folio || `Compra #${compra.id}`}
                            </p>
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                              {compra.detalle_compra.length} partidas
                            </span>
                          </div>
                          <p className="mt-1 truncate text-xs text-slate-500">
                            {compra.proveedor?.nombre || "Proveedor no registrado"}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {new Intl.DateTimeFormat("es-MX", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            }).format(new Date(compra.created_at))}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold tracking-tight text-slate-900">
                          {moneda.format(Number(compra.total ?? 0))}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-emerald-600">
                          Compra registrada
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-4 md:px-6">
                <p className="text-xs text-slate-400">
                  Historial de movimientos de compra
                </p>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 transition group-hover:gap-2.5">
                  Ver historial
                  <ChevronRight size={15} />
                </span>
              </div>
            </section>


            <section
              onClick={() => navigate("/inventario")}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate("/inventario");
                }
              }}
              role="link"
              tabIndex={0}
              className="cursor-pointer group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 md:px-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-100">
                    <History size={20} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800">
                      Movimientos recientes
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Actividad reciente del inventario
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 text-sm font-semibold text-indigo-600">
                  <span className="hidden sm:inline">Ver inventario</span>
                  <ChevronRight
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {cargandoMovimientos ? (
                  Array.from({ length: 4 }).map((_, index) => (
                    <div
                      key={index}
                      className="flex animate-pulse items-center gap-3 px-5 py-4"
                    >
                      <div className="h-10 w-10 rounded-xl bg-slate-100" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-2/3 rounded bg-slate-100" />
                        <div className="h-2.5 w-1/3 rounded bg-slate-100" />
                      </div>
                      <div className="h-4 w-16 rounded bg-slate-100" />
                    </div>
                  ))
                ) : errorMovimientos ? (
                  <div className="px-5 py-8 text-center">
                    <p className="text-sm text-rose-600">
                      No se pudieron cargar los movimientos.
                    </p>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        void cargarMovimientosRecientes();
                      }}
                      className="mt-2 cursor-pointer text-sm font-semibold text-indigo-600 transition hover:text-indigo-800"
                    >
                      Intenta nuevamente
                    </button>
                  </div>
                ) : movimientosRecientes.length === 0 ? (
                  <div className="px-5 py-10 text-center">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-50 text-slate-300">
                      <History size={25} />
                    </div>
                    <p className="text-sm font-semibold text-slate-600">
                      Sin movimientos recientes
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Cuando se registre actividad aparecerá aquí
                    </p>
                  </div>
                ) : (
                  movimientosRecientes.map((movimiento) => {
                    const estilo = obtenerEstiloMovimiento(
                      movimiento.tipo,
                      movimiento.signo_ajuste
                    );
                    const IconoMovimiento = estilo.icono;

                    return (
                      <div
                        key={movimiento.id}
                        className="flex items-center gap-3 px-5 py-4 transition-colors group-hover:bg-slate-50/50"
                      >
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${estilo.fondo} ${estilo.color}`}
                        >
                          <IconoMovimiento size={19} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {movimiento.producto?.nombre ?? "Producto desconocido"}
                          </p>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                            <span>{estilo.etiqueta}</span>

                            {movimiento.producto?.codigo_barras && (
                              <>
                                <span className="text-slate-300">·</span>
                                <span>{movimiento.producto.codigo_barras}</span>
                              </>
                            )}

                            <span className="text-slate-300">·</span>
                            <span>
                              {movimiento.usuario?.nombre ?? "Usuario desconocido"}
                            </span>
                          </div>

                          <p className="mt-1 text-xs text-slate-400">
                            {formatearFechaMovimiento(movimiento.created_at)}
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <p className={`text-sm font-bold ${estilo.color}`}>
                            {(estilo.etiqueta === "Salida") ||
                              (estilo.etiqueta === "Ajuste salida")
                              ? "-"
                              : "+"}
                            {numero.format(Math.abs(movimiento.cantidad))}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {movimiento.producto?.unidad_stock ?? "unidades"}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

          </div>
        </section>


        <section
          onClick={() => navigate("/ganancias-mensuales")}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              navigate("/ganancias-mensuales");
            }
          }}
          role="link"
          tabIndex={0}
          className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 md:p-7"
        >
          <div className="flex flex-col gap-5">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-100">
                  <ChartNoAxesCombined size={20} />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Evolución financiera
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Comparativa de ventas, ganancias y gastos registrados.
                  </p>
                </div>
              </div>

              <div
                className="flex flex-col gap-3"
                onClick={(event) => event.stopPropagation()}
                onKeyDown={(event) => event.stopPropagation()}
              >
                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="periodo-historial"
                    className="text-xs font-semibold text-slate-500"
                  >
                    Periodo:
                  </label>

                  <select
                    id="periodo-historial"
                    value={periodoHistorial}
                    onChange={(event) => {
                      const nuevoPeriodo = event.target.value as PeriodoHistorial;

                      if (nuevoPeriodo === "personalizado") {
                        const [anio, mes] = mesFinanzas
                          .split("-")
                          .map(Number);

                        const inicio = new Date(anio, mes - 1 - 5, 1);

                        setFechaInicioHistorial(
                          `${inicio.getFullYear()}-${String(
                            inicio.getMonth() + 1
                          ).padStart(2, "0")}`
                        );

                        setFechaFinHistorial(mesFinanzas);
                      }

                      setPeriodoHistorial(nuevoPeriodo);
                    }}
                    className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 outline-none transition hover:border-blue-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  >
                    <option value="6">Últimos 6 meses</option>
                    <option value="12">Últimos 12 meses</option>
                    <option value="anio">Año actual</option>
                    <option value="personalizado">Personalizado</option>
                  </select>
                </div>

                {periodoHistorial === "personalizado" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="historial-desde"
                        className="text-[11px] font-semibold text-slate-400"
                      >
                        Desde
                      </label>

                      <input
                        id="historial-desde"
                        type="month"
                        value={fechaInicioHistorial}
                        max={fechaFinHistorial}
                        onChange={(event) =>
                          setFechaInicioHistorial(event.target.value)
                        }
                        className="min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-medium text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="historial-hasta"
                        className="text-[11px] font-semibold text-slate-400"
                      >
                        Hasta
                      </label>

                      <input
                        id="historial-hasta"
                        type="month"
                        value={fechaFinHistorial}
                        min={fechaInicioHistorial}
                        onChange={(event) =>
                          setFechaFinHistorial(event.target.value)
                        }
                        className="min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-medium text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-4 text-xs font-medium text-slate-500">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                Ventas
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Ganancias
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                Gastos
              </span>
            </div>
          </div>

          {cargandoHistorial ? (
            <div className="mt-8 flex h-56 items-center justify-center text-sm text-slate-400">
              Cargando información financiera...
            </div>
          ) : errorHistorial ? (
            <div className="mt-8 flex h-56 flex-col items-center justify-center gap-3 text-sm text-rose-600">
              No se pudo cargar la información financiera.
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  void cargarHistorialFinanciero();
                }}
                className="cursor-pointer font-semibold underline"
              >
                Reintentar
              </button>
            </div>
          ) : historialFinanciero.length === 0 ? (
            <div className="mt-8 flex h-56 flex-col items-center justify-center text-sm text-slate-400">
              <ChartNoAxesCombined size={28} className="mb-2 text-slate-300" />
              No hay información disponible.
            </div>
          ) : (
            <div className="mt-8">
              <div className="mt-8 overflow-x-auto rounded-xl bg-slate-50/60">
                <div
                  className="flex h-64 items-end justify-around gap-3 px-3 pt-4 sm:gap-6 sm:px-5"
                  style={{
                    minWidth: `${Math.max(
                      historialFinanciero.length * 76,
                      600
                    )}px`,
                  }}
                >
                  {historialFinanciero.map((mes) => (
                    <div
                      key={mes.clave}
                      className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                    >
                      <div className="flex h-full w-full items-end justify-center gap-1.5 sm:gap-2">
                        {[
                          {
                            valor: mes.ventas,
                            color: "bg-blue-500",
                            nombre: "Ventas",
                          },
                          {
                            valor: mes.ganancia,
                            color: "bg-emerald-500",
                            nombre: "Ganancias",
                          },
                          {
                            valor: mes.gastos,
                            color: "bg-rose-400",
                            nombre: "Gastos",
                          },
                        ].map((barra) => {
                          const altura =
                            maximoGrafica > 0
                              ? Math.max(
                                barra.valor > 0 ? 3 : 0,
                                (barra.valor / maximoGrafica) * 100
                              )
                              : 0;

                          return (
                            <div
                              key={barra.nombre}
                              title={`${barra.nombre}: ${moneda.format(
                                barra.valor
                              )}`}
                              className={`w-full max-w-8 rounded-t-md transition-all duration-300 ${barra.color}`}
                              style={{
                                height: `${altura}%`,
                              }}
                            />
                          );
                        })}
                      </div>

                      <p className="mt-3 whitespace-nowrap text-xs font-semibold capitalize text-slate-500">
                        {mes.etiqueta}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400 sm:flex-row sm:justify-between">
                <span>Valores en pesos mexicanos (MXN).</span>

                {historialFinanciero.length > 0 && (
                  <span>
                    Periodo: {historialFinanciero[0].etiqueta} –{" "}
                    {historialFinanciero[historialFinanciero.length - 1].etiqueta}
                  </span>
                )}
              </div>
              <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4 text-xs text-slate-400 sm:flex-row sm:justify-between">
                <span>Valores en pesos mexicanos (MXN).</span>
                <span>
                  Periodo terminado en {mesFinanzas}
                </span>
              </div>
            </div>
          )}
        </section>



        <section>
          <div className="mb-5">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Operaciones de bodega
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Seguimiento de movimientos que requieren atención.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Pedidos */}
            <article
              onClick={() => navigate("/pedidos-bodega")}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate("/pedidos-bodega");
                }
              }}
              role="link"
              tabIndex={0}
              className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-100">
                  <ClipboardList size={22} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    Pedidos
                  </span>
                  <ArrowUpRight
                    size={17}
                    className="text-slate-300 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-600"
                  />
                </div>
              </div>

              <p className="mt-5 text-sm font-medium text-slate-500">
                Pedidos pendientes de surtir
              </p>

              <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                {cargandoOperaciones
                  ? "—"
                  : numero.format(operaciones.pedidos)}
              </p>

              <p className="mt-2 text-xs text-slate-400">
                Incluye pedidos pendientes y en proceso.
              </p>
            </article>

            {/* Traspasos */}
            <article
              onClick={() => navigate("/listas")}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate("/listas");
                }
              }}
              role="link"
              tabIndex={0}
              className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-amber-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 transition-colors group-hover:bg-amber-100">
                  <Boxes size={22} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                    Traspasos
                  </span>
                  <ArrowUpRight
                    size={17}
                    className="text-slate-300 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-amber-600"
                  />
                </div>
              </div>

              <p className="mt-5 text-sm font-medium text-slate-500">
                Traspasos por recibir
              </p>

              <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                {cargandoOperaciones
                  ? "—"
                  : numero.format(operaciones.traspasos)}
              </p>

              <p className="mt-2 text-xs text-slate-400">
                Enviados y todavía no recibidos.
              </p>
            </article>

            {/* Diferencias */}
            <article
              onClick={() => navigate("/listas")}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  navigate("/listas");
                }
              }}
              role="link"
              tabIndex={0}
              className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition-colors group-hover:bg-indigo-100">
                  <AlertTriangle size={22} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                    Diferencias
                  </span>
                  <ArrowUpRight
                    size={17}
                    className="text-slate-300 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-indigo-600"
                  />
                </div>
              </div>

              <p className="mt-5 text-sm font-medium text-slate-500">
                Traspasos con diferencias
              </p>

              <p className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                {cargandoOperaciones
                  ? "—"
                  : numero.format(operaciones.traspasosConDiferencia)}
              </p>

              <p className="mt-2 text-xs text-slate-400">
                Recibidos con cantidades diferentes.
              </p>
            </article>
          </div>
        </section>


        <footer className="flex flex-col gap-2 border-t border-slate-200/80 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>Gestión de Bodega · Panel de administración</p>
          <p>Inventario y operaciones centralizadas</p>
        </footer>
      </div>
    </div>
  );
}