
import { useEffect, useRef, useState, type ReactNode } from "react";
import { supabase } from "../lib/supabase";
import {
  AuthContext,
  type PerfilUsuario,
  type AuthContextType,
} from "./AuthContext";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [usuario, setUsuario] = useState<PerfilUsuario | null>(null);
  const [loading, setLoading] = useState(true);

  // Mantiene el usuario actual accesible desde el callback de Supabase.
  const usuarioRef = useRef<PerfilUsuario | null>(null);

  // Evita ejecutar dos consultas simultáneas para el mismo usuario.
  const solicitudEnCursoRef = useRef<string | null>(null);

  useEffect(() => {
    let mounted = true;
    let solicitudActual = 0;

    const cargarPerfil = async (userId: string) => {
      // Si ya tenemos cargado este usuario, no necesitamos consultarlo otra vez.
      if (usuarioRef.current?.id === userId && usuarioRef.current.activo) {
        return;
      }

      // Evitar consultas duplicadas.
      if (solicitudEnCursoRef.current === userId) {
        return;
      }

      const solicitud = ++solicitudActual;
      solicitudEnCursoRef.current = userId;

      // No mostrar la pantalla de carga si ya tenemos un usuario válido.
      if (usuarioRef.current?.id !== userId) {
        setLoading(true);
      }

      const { data, error } = await supabase
        .from("usuarios")
        .select("id, nombre, email, rol, sucursal_id, activo")
        .eq("id", userId)
        .maybeSingle();

      if (!mounted || solicitud !== solicitudActual) return;

      solicitudEnCursoRef.current = null;

      if (error) {
        console.error("Error al consultar perfil:", error);
        usuarioRef.current = null;
        setUsuario(null);
        setLoading(false);
        return;
      }

      if (!data || !data.activo) {
        console.warn("No se encontró un perfil activo para:", userId);
        usuarioRef.current = null;
        setUsuario(null);
        setLoading(false);
        return;
      }
      usuarioRef.current = data as PerfilUsuario;
      setUsuario(data as PerfilUsuario);
      setLoading(false);
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {

      if (event === "SIGNED_OUT" || !session?.user) {
        solicitudActual++;
        solicitudEnCursoRef.current = null;
        usuarioRef.current = null;

        setUsuario(null);
        setLoading(false);
        return;
      }

      if (
        event === "INITIAL_SESSION" ||
        event === "SIGNED_IN" ||
        event === "USER_UPDATED"
      ) {
        setTimeout(() => {
          if (mounted && session.user) {
            void cargarPerfil(session.user.id);
          }
        }, 0);
      }
    });

    return () => {
      mounted = false;
      solicitudActual++;
      solicitudEnCursoRef.current = null;
      subscription.unsubscribe();
    };
  }, []);

  const value: AuthContextType = {
    usuario,
    loading,
    esAdmin: usuario?.rol === "admin",
    esBodega: usuario?.rol === "bodega",
    esTienda: usuario?.rol === "tienda",
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
