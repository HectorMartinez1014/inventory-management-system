
import Sidebar from "./sidebar";
import TopBar from "./topBar";
import Notificaciones from "./Notificaciones";
import { useState } from "react";
import { Outlet } from "react-router-dom";

export default function Layout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div className="min-h-screen bg-slate-50">
            <Sidebar
                open={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />

            <div className="relative lg:ml-64">
                <TopBar
                    onOpen={() => setSidebarOpen(true)}
                />

                <Notificaciones />

                <main className="p-4 pt-4 md:p-6 lg:pt-5">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
