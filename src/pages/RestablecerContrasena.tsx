import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react";
import { supabase } from "../lib/supabase";

export default function RestablecerContrasena() {
    const [ready, setReady] = useState(false);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const navigate = useNavigate();

    useEffect(() => {
        const { data: listener } = supabase.auth.onAuthStateChange(
            (event, session) => {
                if (event === "PASSWORD_RECOVERY" && session) {
                    setReady(true);
                    setErrorMsg("");
                }

                if (event === "INITIAL_SESSION" && session && window.location.hash.includes("type=recovery")) {
                    setReady(true);
                }
            }
        );
        return () => {
            listener.subscription.unsubscribe();
        };
    }, []);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (loading) return;

        setErrorMsg("");

        if (password.length < 8) {
            setErrorMsg("La contraseña de tener al menos 9 caracteres.");
            return;
        }

        if (password !== confirmPassword) {
            setErrorMsg("Las contraseñas no coinciden.");
            return;
        }
        setLoading(false);
        try {
            const { error } = await supabase.auth.updateUser({
                password,
            });
            if (error) {
                setErrorMsg("No pudimos cambiar la contraseña. Solicite un nuevo enlace e inténtelo de nuevo o hable con un administrador.");
                return;
            }
            setSuccess(true);
        } catch {
            setErrorMsg("Ocurrió un problema de conexión. Inténtelo nuevamente.");
        } finally {
            setLoading(false);
        }
    };

    const handleReturnToLogin = async () => {
        await supabase.auth.signOut();

        navigate("/login", { replace: true });
    };

    return (
        <main className="flex min-h-screen min-h-[100dvh] items-center justify-center bg-slate-50 px-5 py-10">
            <section className="w-full max-w-md">
                <div className="mb-7 text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 text-2xl font-extrabold text-white shadow-lg shadow-blue-600/20">
                        PS
                    </div>
                    <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                        Nueva contraseña
                    </h1>
                    <p className="mt-3 text-sm leading-6 text-slate-500 sm:text-base">
                        Crea una contraseña nueva para tu cuenta de Inventario PS.
                    </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50 sm:rounded-3xl sm:p-8">
                    {success ? (
                        <div className="text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                                <CheckCircle2 size={28}/>
                            </div>
                            <h2 className="mt-4 text-lg font-bold text-slate-900">
                                Contraseña actualizada
                            </h2>
                            <p className="mt-2 text-sm leading-6 text-slate-600">
                                Tu contraseña se cambió correctamente. Ya puedes iniciar sesión con ella.
                            </p>
                            <button
                                type="button"
                                onClick={handleReturnToLogin}
                                className="mt-6 min-h-12 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/25 cursor-pointer"
                            >
                                Volver al inicio de sesión
                            </button>
                        </div>
                    ) : !ready ? (
                        <div className="py-3 text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                                <LockKeyhole size={26}/>
                            </div>
                            <h2 className="mt-4 text-lg font-bold text-slate-900">
                                Enlace pendiente de validar
                            </h2>
                            <p className="mt-2 text-sm leading-6 text-slate-600">
                                Necesitas abrir el enlace de recuperación que recibiste por correo. Si expiró o ya lo usaste, solicita uno nuevo.
                            </p>
                            <Link to="/recuperar-contrasena"
                                className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 cursor-pointer"
                            >
                                Solicita otro enclace
                            </Link>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-5">
                            {errorMsg && (
                                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                    {errorMsg}
                                </div>
                            )}
                            <div>
                                <label htmlFor="new-password" className="mb-2 block text-sm font-semibold text-slate-700">Nueva contraseña</label>
                                <div className="relative">
                                    <input
                                        id="new-password"
                                        type={showPassword ? "text" : "password"}
                                        autoComplete="new-password"
                                        minLength={8}
                                        required
                                        disabled={loading}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Mínimo 8 caracteres"
                                        className="w-full rounded-xl border border-slate-300 px-4 py-3.5 pr-12 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:bg-slate-50"
                                    />
                                    <button
                                        type="button"
                                        disabled={loading}
                                        onClick={() => setShowPassword((value) => !value)}
                                        aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                                        className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                                    >
                                        {showPassword ? (
                                            <EyeOff size={20}/>
                                        ) : (
                                            <Eye size={20}/>
                                        )}
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label htmlFor="confirm-password" className="mb-2 block text-sm font-semibold text-slate-700">Confirmar contraseña</label>
                                <div className="relative">
                                    <input
                                        id="confirm-password"
                                        type={showConfirmPassword ? "text" : "password"}
                                        autoComplete="new-password"
                                        minLength={8}
                                        required
                                        disabled={loading}
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        placeholder="Escribe la contraseña de nuevo"
                                        className="w-full rounded-xl border border-slate-300 px-4 py-3.5 pr-12 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:bg-slate-50"
                                    />
                                    <button
                                        type="button"
                                        disabled={loading}
                                        onClick={() => setShowConfirmPassword(
                                            (value) => !value
                                        )}
                                        aria-label={showConfirmPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                                        className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                                    >
                                        {showConfirmPassword ? (
                                            <EyeOff size={20}/>
                                        ) : (
                                            <Eye size={20}/>
                                        )}
                                    </button>
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="cursor-pointer flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/25 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {loading ? (
                                    <>
                                        <LoaderCircle size={19} className="animate-spin"/>
                                        Actualizando...
                                    </>
                                ) : (
                                    "Guardar nueva contraseña"
                                )}
                            </button>
                        </form>
                    )}
                    {!success && (
                        <div className="mt-6 border-t border-slate-100 pt-5">
                            <Link to="/login" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-blue-600">
                                <ArrowLeft size={17}/>
                                Volver al inicio de sesión
                            </Link>
                        </div>
                    )}
                </div>
            </section>
        </main>
    );
}