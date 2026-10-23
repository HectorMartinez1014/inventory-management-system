import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/layout";
import Dashboard from "./pages/Dashboard";
import Compras from "./pages/Compras";
import Inventario from "./pages/Inventario";
import Listas from "./pages/Listas";
import Proveedores from "./pages/Proveedores";
import Productos from "./pages/Productos";
import Login from "./pages/login";
import Administracion from "./pages/Administracion"
import { Toaster } from "react-hot-toast";
import DetalleLista from "./pages/DetalleLista"
import Surtido from "./pages/Surtido";
import HistorialListas from "./pages/HistorialListas";
import DetalleListaHist from "./pages/DetalleListaHist";
import HistorialCompras from "./pages/HistorialCompras";
import ListasCompras from "./pages/ListasCompra";
import HistorialListasCompra from "./pages/HistorialListasCompra";
import { NavigationGuardProvider } from "./context/NavigationGuardProvider";
import PedidosBodega from "./pages/PedidosBodega";
import GananciasMensuales from "./pages/GananciasMensuales";
import RecuperarContrasena from "./pages/RecuperarContrasena";
import RestablecerContrasena from "./pages/RestablecerContrasena";

function App() {
    return (
      <BrowserRouter>
          <Toaster
            position="top-center"
            toastOptions={{
              duration: 2000,
              style: {
                borderRadius: "12px",
                background: "#333",
                color: "#fff",
              },
            }}
          />
          <NavigationGuardProvider>
          <Routes>
            <Route path="/recuperar-contrasena" element={<RecuperarContrasena/>}/>
            <Route path="/restablecer-contrasena" element={<RestablecerContrasena/>}/>
            <Route path="/login" element={<Login />} />
            <Route path="/*"
              element={
                <Layout>
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/compras" element={<Compras />} />
                    <Route path="/listas" element={<Listas />} />
                    <Route path="/listas/:id" element={<DetalleLista />} />
                    <Route path="/surtido/:id" element={<Surtido />} />
                    <Route path="/proveedores" element={<Proveedores />} />
                    <Route path="/inventario" element={<Inventario />} />
                    <Route path="/productos" element={<Productos />} />
                    <Route path="/administracion" element={<Administracion/>}/>
                    <Route path="/listas/historialListas" element={<HistorialListas/>}/>
                    <Route path="/listas/historialListas/detalleListaHist/:id" element={<DetalleListaHist/>}/>
                    <Route path="/compras/historial" element={<HistorialCompras/>}/>
                    <Route path="/listas-compra" element={<ListasCompras/>}/>
                    <Route path="/listas-compra/historial-listas-compra" element={<HistorialListasCompra/>}/>
                    <Route path="/pedidos-bodega" element={<PedidosBodega/>}/>
                    <Route path="/ganancias-mensuales" element={<GananciasMensuales/>}/>
                  </Routes>
                </Layout>
              }
            />
          </Routes>
       </NavigationGuardProvider>
      </BrowserRouter>

    );
  }
export default App;