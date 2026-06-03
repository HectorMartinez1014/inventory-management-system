import Sidebar from "./sidebar";

export default function Layout({ children }: { children: React.ReactNode }) {
    return (
        <div className="bg-gray-100 min-h-screen">
            <Sidebar />
            <main className="ml-64 p-6">
                {children}
            </main>
        </div>
    );
}