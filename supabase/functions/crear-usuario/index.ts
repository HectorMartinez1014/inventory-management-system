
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

        // 2. Verificar la identidad del usuario con Supabase Auth.
        const supabaseAuth = createClient(
            Deno.env.get("SUPABASE_URL")!,
            Deno.env.get("SUPABASE_ANON_KEY")!
        );

        const { data: authData, error: authError } =
            await supabaseAuth.auth.getUser(token);

        if (authError || !authData.user) {
            return responder({ error: "Sesión inválida o expirada" }, 401);
        }

        // 3. Crear el cliente administrativo.
        // Se utiliza únicamente después de verificar la identidad.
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
            return responder({ error: "No se pudieron verificar los permisos" }, 500);
        }

        if (usuarioActual?.rol !== "admin" || usuarioActual.activo !== true) {
            return responder({ error: "No tienes permisos para realizar esta operación" }, 403);
        }

        // 5. Validar los datos recibidos.
        const body = await req.json();
        if (!body || typeof body !== "object" || Array.isArray(body)) {
            return responder({ error: "Los datos enviados no son válidos" }, 400);
        }

        const nombre = typeof body.nombre === "string"
            ? body.nombre.trim()
            : "";

        const email = typeof body.email === "string"
            ? body.email.trim().toLowerCase()
            : "";

        const password = typeof body.password === "string"
            ? body.password
            : "";

        const rol = body.rol;

        const sucursalId = Number(body.sucursal_id);

        if (!nombre || nombre.length < 3 || nombre.length > 100) {
            return responder({ error: "El nombre no es válido" }, 400);
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return responder({ error: "El correo no es válido" }, 400);
        }

        if (password.length < 8 || password.length > 72) {
            return responder({ error: "La contraseña debe tener entre 8 y 72 caracteres" }, 400);
        }

        const rolesPermitidos = ["admin", "bodega", "tienda"];

        if (!rolesPermitidos.includes(rol)) {
            return responder({ error: "El rol seleccionado no es válido" }, 400);
        }

        if (!Number.isSafeInteger(sucursalId) || sucursalId <= 1) {
            return responder({ error: "La sucursal seleccionada no es válida" }, 400);
        }

        // 6. Comprobar que la sucursal exista y no sea la bodega principal.
        const { data: sucursal, error: sucursalError } =
            await supabaseAdmin
                .from("sucursales")
                .select("id")
                .eq("id", sucursalId)
                .neq("id", 1)
                .maybeSingle();

        if (sucursalError) {
            console.error("Error verificando sucursal");
            return responder({ error: "No se pudo verificar la sucursal" }, 500);
        }

        if (!sucursal) {
            return responder({ error: "La sucursal seleccionada no existe" }, 400);
        }

        // 7. Crear el usuario en Supabase Auth.
        const { data: nuevoUsuario, error: crearAuthError } =
            await supabaseAdmin.auth.admin.createUser({
                email,
                password,
                email_confirm: true,
            });

        if (crearAuthError || !nuevoUsuario.user) {
            console.error("Error creando usuario en Auth");
            return responder({ error: "No se pudo crear el usuario. Verifica que el correo no esté registrado." }, 400);
        }

        // 8. Registrar el usuario en nuestra tabla.
        const { error: insertarError } = await supabaseAdmin
            .from("usuarios")
            .insert({
                id: nuevoUsuario.user.id,
                nombre,
                email,
                rol,
                sucursal_id: sucursalId,
                activo: true,
            });

        // 9. Si falla el registro, eliminar el usuario de Auth.
        if (insertarError) {
            console.error("Error registrando usuario en la tabla usuarios");

            await supabaseAdmin.auth.admin.deleteUser(nuevoUsuario.user.id);

            return responder({ error: "No se pudo registrar el usuario en el sistema" }, 500);
        }

        return responder({ success: true }, 200);

    } catch {
        console.error("Error interno al crear usuario");
        return responder({ error: "Error interno del servidor" }, 500);
    }
});
