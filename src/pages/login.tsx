import { useState } from "react";
import { supabase } from "../lib/supabase";
import { useNavigate } from "react-router-dom";

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errorMsg, setErrorMsg] = useState("");

    const navigate = useNavigate();

    const handleLogin = async () => {
        const { error } = await supabase.auth.signInWithPassword({
            email,
            password
        });
        if (error) {
            setErrorMsg(error.message);
        } else {
        navigate("/productos")
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100">
            <div className="bg-white p-6 rounded-x1 shadow w-full max-w-sm">    
                <h2 className="text-x1 font-bold mb-4 text-center">Iniciar Sesión</h2>
                {errorMsg && (
                    <div className="bg-red-100 text-red-700 p-2 rounded mb-3">
                        {errorMsg}
                    </div>
                )}
                <input 
                    type="email" 
                    placeholder="Correo"
                    className="w-full border p-2 rounde mb-3"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
                
                <input type="password" 
                    placeholder="Contraseña"
                    className="w-full border p-2 rounded mb-4"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />

                <button
                    onClick={handleLogin}
                    className="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700 cursor-pointer"
                >
                    Entrar
                </button>
            </div>

        </div>
    );
}