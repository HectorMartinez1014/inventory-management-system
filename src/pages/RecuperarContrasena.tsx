import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, LoaderCircle, Mail } from "lucide-react";
import { supabase } from "../lib/supabase";

export default function RecuperarContrasena () {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (loading) return;

        setLoading(true);
        setErrorMsg("");
        setSent(false);

        try {
            const { error } = await supabase.auth.resetPasswordForEmail(
                email.trim(),
                {
                    redirectTo: `${window.location.origin}/restablecer-contrasena`,
                }
            );
            if (error) {
                setErrorMsg("No pudimos procesar la solicitud. Verifica el correo e inténtalo de nuevo.");
                return;
            }
            setSent(true);
        } catch {
            setErrorMsg("Ocurrió un problema de conexión. Inténtalo nuevamente.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="flex min-h-screen min-h-[100dvh] items-center justify-center bg-slate-50 px-5 py-10">
            <section className="w-full max-w-md">
                <div className="mb-7 text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 font-extrabold text-white shadow-lg shadow-blue-600/20">
                        PS
                    </div>
                    <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                        Recuperar contraseña
                    </h1>
                    <p className="mt-3 text-sm leading-6 text-slate-500 sm:text-base">
                        Te enviaremos un enlace para que puedas crear una contraseña nueva. 
                    </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50 sm:rounded-3xl sm:p-8">
                    {sent ? (
                        <div
                            role="status"
                            className="text-center"
                        >
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                                <CheckCircle2 size={28}/>
                            </div>
                            <h2 className="mt-4 text-lg font-bold text-slate-900">
                                Revisa tu correo
                            </h2>
                            <p className="mt-2 wrap-break-word text-sm leading-6 text-slate-600">
                                Si existe una cuenta asociada a ese correo, recibirás un enlace para restablecer la contraseña. Revisa también la carpeta de spam.
                            </p>
                            <button
                                type="button"
                                onClick={() => setSent(false)}
                                className="mt-5 text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                            >
                                Intentar con otro correo
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-5">
                            {errorMsg && (
                                <div
                                    role="alert"
                                    className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                                >
                                    {errorMsg}
                                </div>
                            )}
                            <div>
                                <label htmlFor="recovery-email" className="mb-2 block text-sm font-semibold text-slate-700">Correo electrónico</label>
                                <div className="relative">
                                    <Mail size={19} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"/>
                                    <input 
                                        type="email" 
                                        id="recovery-email"
                                        name="email"
                                        autoComplete="email"
                                        inputMode="email"
                                        autoCapitalize="none"
                                        spellCheck={false}
                                        required
                                        disabled={loading}
                                        value={email}
                                        onChange={(e) => {
                                            setEmail(e.target.value);
                                            setErrorMsg("");
                                        }}
                                        placeholder="nombre@gmail.com"
                                        className="w-full rounded-xl border border-slate-300 py-3.5 pl-11 pr-4 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:bg-slate-50"
                                    />
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3.5 font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/25 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                            >
                                {loading ? (
                                    <>
                                        <LoaderCircle size={19} className="animate-spin"/>
                                        Enviando...
                                    </>
                                ) : (
                                    "Enviar enlace de recuperación"
                                )}
                            </button>
                        </form>
                    )}
                    <div className="mt-6 border-t border-slate-100 pt-5">
                        <Link to="/login" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-blue-600">
                            <ArrowLeft size={17}/>
                            Volver al inicio de sesión
                        </Link>
                    </div>
                </div>
                <p className="mt-6 text-center text-xs text-slate-400">
                     © {new Date().getFullYear()} Inventario PS
                </p>
            </section>
        </main>
    )
}