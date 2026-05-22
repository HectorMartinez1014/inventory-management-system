import { useState } from "react";
import { supabase } from "../lib/supabase";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, ShieldCheck, Boxes, ClipboardList } from "lucide-react";

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const navigate = useNavigate();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setErrorMsg("");

        const { error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            if (error.message.includes("Invalid login credentials")) {
                setErrorMsg("Correo o contraseña incorrectos");
            } else {
                setErrorMsg("Error al iniciar sesión");
            }

            setLoading(false);
            return;
        }

        navigate("/listas");
    };

    return (
        <div className="min-h-screen grid lg:grid-cols-2 bg-gray-950">

            {/* LEFT */}
            <div className="hidden lg:flex relative overflow-hidden bg-gradient-to-br from-blue-700 via-indigo-800 to-gray-950 text-white">

                {/* BLURS */}
                <div className="absolute inset-0 overflow-hidden">
                    <div className="absolute top-0 left-0 w-96 h-96 bg-cyan-400/20 rounded-full blur-3xl" />
                    <div className="absolute bottom-0 right-0 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl" />
                </div>

                <div className="relative z-10 flex flex-col justify-between h-full p-14">

                    {/* TOP */}
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-3xl bg-white/10 backdrop-blur-xl border border-white/10 flex items-center justify-center text-2xl font-bold">
                            PS
                        </div>

                        <div>
                            <h1 className="text-3xl font-bold">
                                Inventario PS
                            </h1>
                            <p className="text-blue-100">
                                Gestión inteligente de inventario
                            </p>
                        </div>
                    </div>

                    {/* CENTER */}
                    <div className="max-w-xl">

                        <h2 className="text-6xl font-black leading-tight">
                            Controla tu inventario en tiempo real
                        </h2>

                        <p className="text-blue-100 text-xl mt-6 leading-relaxed">
                            Administra productos, bodega, listas de surtido
                            y movimientos desde una sola plataforma moderna.
                        </p>

                        <div 
                        className="space-y-5 mt-10">

                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                                    <Boxes size={22} />
                                </div>

                                <div>
                                    <p className="font-semibold">
                                        Control total de productos
                                    </p>
                                    <p className="text-sm text-blue-100">
                                        Inventario actualizado automáticamente
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                                    <ClipboardList size={22} />
                                </div>

                                <div>
                                    <p className="font-semibold">
                                        Listas de surtido inteligentes
                                    </p>
                                    <p className="text-sm text-blue-100">
                                        Flujo rápido entre bodega y sucursales
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center">
                                    <ShieldCheck size={22} />
                                </div>

                                <div>
                                    <p className="font-semibold">
                                        Seguridad y control de acceso
                                    </p>
                                    <p className="text-sm text-blue-100">
                                        Roles y permisos personalizados
                                    </p>
                                </div>
                            </div>

                        </div>

                    </div>

                    {/* FOOTER */}
                    <div className="text-sm text-blue-100">
                        © 2026 Inventario PS
                    </div>

                </div>
            </div>

            {/* RIGHT */}
            <div className="flex items-center justify-center p-6">

                <div className="w-full max-w-md">

                    <div className="bg-white rounded-[2.5rem] shadow-2xl p-8 border border-gray-200">

                        <div className="text-center mb-8">

                            <div className="w-20 h-20 mx-auto bg-blue-600 rounded-3xl flex items-center justify-center text-3xl font-bold text-white shadow-xl">
                                PS
                            </div>

                            <h2 className="text-4xl font-bold text-gray-800 mt-5">
                                Bienvenido
                            </h2>

                            <p className="text-gray-500 mt-3">
                                Inicia sesión para continuar
                            </p>

                        </div>

                        {errorMsg && (
                            <div className="bg-red-100 border border-red-200 text-red-700 p-4 rounded-2xl mb-5 text-sm">
                                {errorMsg}
                            </div>
                        )}

                        <form className="space-y-5"
                            onSubmit={handleLogin}
                        >

                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                    Correo electrónico
                                </label>

                                <input
                                    type="email"
                                    placeholder="correo@gmail.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="w-full rounded-2xl border border-gray-300 px-4 py-4 outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                    Contraseña
                                </label>

                                <div className="relative">

                                    <input
                                        type={showPassword ? "text" : "password"}
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full rounded-2xl border border-gray-300 px-4 py-4 pr-14 outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition"
                                    />

                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition cursor-pointer"
                                    >
                                        {showPassword ? (
                                            <EyeOff size={22} />
                                        ) : (
                                            <Eye size={22} />
                                        )}
                                    </button>

                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white py-4 rounded-2xl font-semibold transition shadow-lg cursor-pointer"
                            >
                                {loading ? "Entrando..." : "Entrar"}
                            </button>

                        </form>

                    </div>

                </div>

            </div>

        </div>
    );
}