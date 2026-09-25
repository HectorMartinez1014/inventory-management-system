import Sidebar from "./sidebar";
import TopBar from "./topBar";
import { useState } from "react";

export default function Layout({ children }: { children: React.ReactNode }) {

    const [sidebarOpen, setSidebarOpen] = useState(false);


    return (
        <div className="bg-slate-50 min-h-screen">
            <Sidebar 
                open={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />
            <div>
                <TopBar 
                    onOpen={() => setSidebarOpen(true)}
                />
            </div>
            <main className="lg:ml-64 p-4 md:p-6">
                {children}
            </main>
        </div>
    );
}