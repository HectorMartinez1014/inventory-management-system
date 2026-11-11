
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import Layout from "./components/layout";
import RutaProtegida from "./components/RutaProtegida";

import Dashboard from "./pages/Dashboard";
import Compras from "./pages/Compras";
import Inventario from "./pages/Inventario";
import Listas from "./pages/Listas";
import Proveedores from "./pages/Proveedores";
import Productos from "./pages/Productos";
import Login from "./pages/login";
import Administracion from "./pages/Administracion";
import DetalleLista from "./pages/DetalleLista";
import Surtido from "./pages/Surtido";
import HistorialListas from "./pages/HistorialListas";
import DetalleListaHist from "./pages/DetalleListaHist";
import HistorialCompras from "./pages/HistorialCompras";
import ListasCompras from "./pages/ListasCompra";
import HistorialListasCompra from "./pages/HistorialListasCompra";
import PedidosBodega from "./pages/PedidosBodega";
import GananciasMensuales from "./pages/GananciasMensuales";

import RecuperarContrasena from "./pages/RecuperarContrasena";
import RestablecerContrasena from "./pages/RestablecerContrasena";

import { NavigationGuardProvider } from "./context/NavigationGuardProvider";
import { AuthProvider } from "./context/AuthProvider";

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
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

                        {/* Rutas públicas */}
                        <Route
                            path="/login"
                            element={<Login />}
                        />

                        <Route
                            path="/recuperar-contrasena"
                            element={<RecuperarContrasena />}
                        />

                        <Route
                            path="/restablecer-contrasena"
                            element={<RestablecerContrasena />}
                        />

                        {/* Rutas privadas */}
                        <Route
                            element={
                                <RutaProtegida
                                    rolesPermitidos={["admin", "bodega", "tienda"]}
                                >
                                    <Layout />
                                </RutaProtegida>
                            }
                        >

                            {/* Dashboard */}
                            <Route
                                path="/"
                                element={
                                    <RutaProtegida rolesPermitidos={["admin", "bodega"]}>
                                        <Dashboard />
                                    </RutaProtegida>
                                }
                            />

                            {/* Compras */}
                            <Route
                                path="/compras"
                                element={
                                    <RutaProtegida rolesPermitidos={["admin", "bodega"]}>
                                        <Compras />
                                    </RutaProtegida>
                                }
                            />

                            <Route
                                path="/compras/historial"
                                element={
                                    <RutaProtegida rolesPermitidos={["admin", "bodega"]}>
                                        <HistorialCompras />
                                    </RutaProtegida>
                                }
                            />

                            {/* Listas */}
                            <Route
                                path="/listas"
                                element={
                                    <RutaProtegida rolesPermitidos={["admin", "bodega", "tienda"]}>
                                        <Listas />
                                    </RutaProtegida>
                                }
                            />

                            <Route
                                path="/listas/:id"
                                element={
                                    <RutaProtegida rolesPermitidos={["admin", "bodega", "tienda"]}>
                                        <DetalleLista />
                                    </RutaProtegida>
                                }
                            />

                            <Route
                                path="/surtido/:id"
                                element={
                                    <RutaProtegida rolesPermitidos={["admin", "bodega"]}>
                                        <Surtido />
                                    </RutaProtegida>
                                }
                            />

                            <Route
                                path="/listas/historialListas"
                                element={
                                    <RutaProtegida rolesPermitidos={["admin", "bodega"]}>
                                        <HistorialListas />
                                    </RutaProtegida>
                                }
                            />

                            <Route
                                path="/listas/historialListas/detalleListaHist/:id"
                                element={
                                    <RutaProtegida rolesPermitidos={["admin", "bodega"]}>
                                        <DetalleListaHist />
                                    </RutaProtegida>
                                }
                            />

                            {/* Proveedores */}
                            <Route
                                path="/proveedores"
                                element={
                                    <RutaProtegida rolesPermitidos={["admin", "bodega"]}>
                                        <Proveedores />
                                    </RutaProtegida>
                                }
                            />

                            {/* Inventario */}
                            <Route
                                path="/inventario"
                                element={
                                    <RutaProtegida rolesPermitidos={["admin", "bodega"]}>
                                        <Inventario />
                                    </RutaProtegida>
                                }
                            />

                            {/* Productos */}
                            <Route
                                path="/productos"
                                element={
                                    <RutaProtegida rolesPermitidos={["admin", "bodega"]}>
                                        <Productos />
                                    </RutaProtegida>
                                }
                            />

                            {/* Administración */}
                            <Route
                                path="/administracion"
                                element={
                                    <RutaProtegida rolesPermitidos={["admin"]}>
                                        <Administracion />
                                    </RutaProtegida>
                                }
                            />

                            {/* Listas de compra */}
                            <Route
                                path="/listas-compra"
                                element={
                                    <RutaProtegida rolesPermitidos={["admin", "bodega"]}>
                                        <ListasCompras />
                                    </RutaProtegida>
                                }
                            />

                            <Route
                                path="/listas-compra/historial-listas-compra"
                                element={
                                    <RutaProtegida rolesPermitidos={["admin", "bodega"]}>
                                        <HistorialListasCompra />
                                    </RutaProtegida>
                                }
                            />

                            {/* Pedidos a bodega */}
                            <Route
                                path="/pedidos-bodega"
                                element={
                                    <RutaProtegida rolesPermitidos={["admin", "bodega", "tienda"]}>
                                        <PedidosBodega />
                                    </RutaProtegida>
                                }
                            />

                            {/* Ganancias */}
                            <Route
                                path="/ganancias-mensuales"
                                element={
                                    <RutaProtegida rolesPermitidos={["admin"]}>
                                        <GananciasMensuales />
                                    </RutaProtegida>
                                }
                            />

                        </Route>
                    </Routes>
                </NavigationGuardProvider>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
