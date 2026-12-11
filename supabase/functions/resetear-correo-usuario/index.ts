
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
        "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const responder = (body: object, status: number) => {
    return new Response(JSON.stringify(body), {
        status,
        headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
        },
    });
};

Deno.serve(async (req) => {
    if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }

    if (req.method !== "POST") {
        return responder({ error: "Método no permitido" }, 405);
    }

    try {
        // 1. Verificar que exista un token de sesión.
        const authorization = req.headers.get("Authorization");

        if (!authorization?.startsWith("Bearer ")) {
            return responder({ error: "No autorizado" }, 401);
        }

        const token = authorization.substring(7);

        // 2. Verificar la identidad del usuario.
        const supabaseAuth = createClient(
            Deno.env.get("SUPABASE_URL")!,
            Deno.env.get("SUPABASE_ANON_KEY")!
        );

        const { data: authData, error: authError } =
            await supabaseAuth.auth.getUser(token);

        if (authError || !authData.user) {
            return responder(
                { error: "Sesión inválida o expirada" },
                401
            );
        }

        // 3. Crear el cliente administrativo.
        const supabaseAdmin = createClient(
            Deno.env.get("SUPABASE_URL")!,
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
        );

        // 4. Comprobar que el usuario autenticado sea administrador.
        const { data: usuarioActual, error: rolError } =
            await supabaseAdmin
                .from("usuarios")
                .select("rol, activo")
                .eq("id", authData.user.id)
                .maybeSingle();

        if (rolError) {
            console.error("Error verificando permisos");
            return responder(
                { error: "No se pudieron verificar los permisos" },
                500
            );
        }

        if (usuarioActual?.rol !== "admin" || usuarioActual.activo !== true) {
            return responder(
                { error: "No tienes permisos para realizar esta operación" },
                403
            );
        }

        // 5. Validar los datos recibidos.
        let body: unknown;

        try {
            body = await req.json();
        } catch {
            return responder(
                { error: "Los datos enviados no son válidos" },
                400
            );
        }

        if (!body || typeof body !== "object" || Array.isArray(body)) {
            return responder(
                { error: "Los datos enviados no son válidos" },
                400
            );
        }

        const payload = body as Record<string, unknown>;

        const userId = typeof payload.userId === "string"
            ? payload.userId.trim()
            : "";

        const correo = typeof payload.correo === "string"
            ? payload.correo.trim()
            : "";

        if (
            !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)
        ) {
            return responder(
                { error: "El usuario seleccionado no es válido" },
                400
            );
        }

        if (
            correo.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
        ) {
            return responder(
                { error: "Ingresa un correo válido" },
                400
            );
        }

        // 6. Actualizar el correo en Auth.
        const { error: authUpdateError } =
            await supabaseAdmin.auth.admin.updateUserById(
                userId,
                { email: correo }
            );

        if (authUpdateError) {
            console.error("Error actualizando correo en Auth");
            return responder(
                { error: "No se pudo actualizar el correo" },
                400
            );
        }

        // 7. Actualizar el correo en la tabla usuarios.
        const { error: usuarioError } =
            await supabaseAdmin
                .from("usuarios")
                .update({ email: correo })
                .eq("id", userId);

        if (usuarioError) {
            console.error("Error actualizando correo en tabla usuarios");
            return responder(
                { error: "No se pudo sincronizar el correo del usuario" },
                500
            );
        }

        return responder({ success: true }, 200);

    } catch {
        console.error("Error interno al actualizar correo");
        return responder(
            { error: "Error interno del servidor" },
            500
        );
    }
});
