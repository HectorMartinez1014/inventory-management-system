import { useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff, ShieldCheck, Boxes, ClipboardList, ArrowRight, CheckCircle2, LoaderCircle } from "lucide-react";

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const navigate = useNavigate();

    const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (loading) return;

        setLoading(true);
        setErrorMsg("");

        try {
            const { error } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password
            });

            if (error) {
                if (error.message.includes("Invalid login credentials")) {
                    setErrorMsg("Correo electrónico o contraseña incorrectos");
                } else {
                    setErrorMsg("No pudimos iniciar sesión. Intentalo nuevamente.");
                }
                return;
            }

            navigate("/listas", { replace: true });
        } catch {
            setErrorMsg("Ocurrió un problema de conexión. Verifica tu internet e inténtalo de nuevo.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen min-h-[100dvh] bg-slate-50 lg:grid lg:grid-cols-2">
            <section className="relative isolate overflow-hidden bg-[#111C36] px-6 py-5 text-white sm:px-8 lg:flex lg:min-h-screen lg:flex-col lg:justify-between lg:px-12 lg:py-10 xl:px-16">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
                >
                    <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl"/>
                    <div className="absolute -bottom-40 -right-20 h-120 w-120 rounded-full bg-indigo-500/20 blur-3xl"/>
                    <div className="absolute inset-0 bg-linear-to-br from-blue-600/10 via-transparent to-indigo-500/10"/>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-lg font-extrabold tracking-tight shadow-lg sm:h-14 sm:w-14 sm:text-xl">
                        PS
                    </div>
                    <div>
                        <h1 className="text-lg font-bold tracking-tight sm:text-xl">
                            Inventario PS
                        </h1>
                        <p className="mt-0.5 text-xs text-blue-200 sm:text-sm">
                            Gestión para tu negocio
                        </p>
                    </div>
                </div>
                <div className="hidden max-w-xl py-12 lg:block">
                    <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-400/10 px-3.5 py-2 text-sm text-blue-100">
                        <CheckCircle2 size={16}/>
                        Todo bajo control
                    </div>
                    <h2 className="text-4xl font-bold leading-[1.15] tracking-tight xl:text-6xl">
                        Administra tu negocio con {" "}
                        <span className="text-blue-300">
                            mayor claridad.
                        </span>
                    </h2>
                    <p className="mt-6 max-w-lg text-base leading-7 text-slate-300 xl:text-lg">
                        Organiza tus productos, coordina las solicitudes de las sucursales y mantén tus operaciones en un solo lugar. 
                    </p>
                    <div className="mt-10 space-y-6">
                        <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/6 text-blue-300">
                                <Boxes size={23}/>
                            </div>
                            <div>
                                <p className="font-semibold text-white">
                                    Gestión de productos
                                </p>
                                <p className="mt-1 text-sm text-slate-400">
                                    Consulta y administra tu catálogo.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/6 text-blue-300">
                                <ClipboardList size={23}/>
                            </div>
                            <div>
                                <p className="font-semibold text-white">
                                    Solicitudes entre sucursales
                                </p>
                                <p className="mt-1 text-sm text-slate-400">
                                    Coordina pedidos y confirma recepciones.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/6 text-blue-300">
                                <ShieldCheck size={23}/>
                            </div>
                            <div>
                                <p className="font-semibold text-white">
                                    Acceso seguro
                                </p>
                                <p className="mt-1 text-sm text-slate-400">
                                    Acceso personalizado según tu usuario.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="pb-1 pt-5 lg:hidden">
                    <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
                        Todo bajo control.
                    </h2>
                    <p className="mt-1  text-sm leading-5 text-slate-300">
                        Tu negocio, organizado en un solo lugar.
                    </p>
                </div>
                <footer className="hidden text-sm text-slate-400 lg:block">
                    © {new Date().getFullYear()} Inventario PS
                    <span className="mx-2 text-slate-600">·</span>
                    Gestión de inventario
                </footer>
            </section>
            <section className="flex items-start justify-center px-5 py-8 sm:px-8 sm:py-12 lg:min-h-screen lg:items-center lg:px-10 lg:py-12 xl:px-16">
                <div className="w-full max-w-105">
                    <div className="mb-7 text-center sm:mb-9">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-xl font-extrabold text-white shadow-lg shadow-blue-600/20 sm:h-16 sm:w-16 sm:text-2xl">
                            PS
                        </div>
                        <h2 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                            Bienvenido
                        </h2>
                        <p className="mt-2 text-sm leading-6 text-slate-500 sm:text-base">
                            Ingresa tus datos para continuar.
                        </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/50 sm:rounded-3xl sm:p-8">
                        {errorMsg && (
                            <div
                                role="alert"
                                aria-live="polite"
                                className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm leading-5 text-red-700"
                            >
                                <ShieldCheck size={19} className="mt-0.5 shrink-0"/>
                                <p>{errorMsg}</p>
                            </div>
                        )}
                        <form onSubmit={handleLogin} className="space-y-5">
                            <div>
                                <label htmlFor="login-email" className="mb-2 block text-sm font-semibold text-slate-700">
                                    Correo electrónico
                                </label>
                                <input 
                                    type="email" 
                                    id="login-email"
                                    name="email"
                                    autoComplete="email"
                                    inputMode="email"
                                    autoCapitalize="none"
                                    spellCheck={false}
                                    required
                                    disabled={loading}
                                    placeholder="correo@correo.com"
                                    value={email}
                                    onChange={(e) => {setEmail(e.target.value); setErrorMsg("");}}
                                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-base text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-50"
                                
                                />
                            </div>
                            <div>
                                <label htmlFor="login-password" className="mb-2 block text-sm font-semibold text-slate-700">Contraseña</label>
                                <div className="relative">
                                    <input 
                                        type={showPassword ? "text" : "password"}
                                        id="login-password"
                                        name="password"
                                        autoComplete="current-password"
                                        required    
                                        disabled={loading}
                                        placeholder="Ingresa tu contraseña"
                                        value={password}
                                        onChange={(e) => {setPassword(e.target.value); setErrorMsg("")}}
                                        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 pr-12 text-base text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-50"
                                    />
                                    <button
                                        type="button"
                                        disabled={loading}
                                        onClick={() => setShowPassword((current) => !current)}
                                        aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                                        aria-pressed={showPassword}
                                        className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                        {showPassword ? (
                                            <EyeOff size={20}/>
                                        ) : (
                                            <Eye size={20}/>
                                        )}
                                    </button>
                                </div>
                                <div className="flex justify-end">
                                    <Link
                                        to="/recuperar-contrasena"
                                        className="text-sm font-semibold text-blue-600 transition hover:text-blue-700"
                                    >
                                        ¿Olvidaste tu contraseña?
                                    </Link>
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                            >
                                {loading ? (
                                    <>
                                        <LoaderCircle size={19} className="animate-spin"/>
                                        <span>Iniciando sesión...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>
                                            Iniciar sesión
                                        </span>
                                        <ArrowRight size={19}/>
                                    </>
                                )}
                            </button>
                        </form>
                        <div className="mt-6 flex items-center justify-center gap-2 border-t border-slate-100 pt-5 text-xs text-slate-500 sm:text-sm">
                            <ShieldCheck size={16} className="shrink-0 text-emerald-600"/>
                            <span>Acceso protegido a tu sistema</span>
                        </div>
                    </div>
                    <p className="mt-6 text-center text-xs text-slate-400 lg:hidden">
                        © {new Date().getFullYear()} Inventario PS
                    </p>
                </div>
            </section>
        </main>
    );
}