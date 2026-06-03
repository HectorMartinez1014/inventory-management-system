import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
        "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
    if (req.method === "OPTIONS") {
        return new Response("ok", {
            headers: corsHeaders,
        });
    }

    try {
        const { userId, correo } = await req.json();

        if (!userId || !correo) {
            return new Response(
                JSON.stringify({
                    error: "Faltan datos",
                }),
                {
                    status: 400,
                    headers: {
                        ...corsHeaders,
                        "Content-Type": "application/json",
                    },
                }
            );
        }

        const supabaseAdmin = createClient(
            Deno.env.get("SUPABASE_URL")!,
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
        );

        // Actualizar Auth
        const { error: authError } =
            await supabaseAdmin.auth.admin.updateUserById(
                userId,
                {
                    email: correo,
                }
            );

        if (authError) {
            console.error("Error actualizando correo en Auth:", authError);

            return new Response(
                JSON.stringify({
                    error: authError.message,
                }),
                {
                    status: 400,
                    headers: {
                        ...corsHeaders,
                        "Content-Type": "application/json",
                    },
                }
            );
        }

        // Actualizar tabla usuarios
        const { error: usuarioError } =
            await supabaseAdmin
                .from("usuarios")
                .update({
                    email: correo,
                })
                .eq("id", userId);

        if (usuarioError) {
            console.error(
                "Error actualizando correo en tabla usuarios:",
                usuarioError
            );

            return new Response(
                JSON.stringify({
                    error: usuarioError.message,
                }),
                {
                    status: 400,
                    headers: {
                        ...corsHeaders,
                        "Content-Type": "application/json",
                    },
                }
            );
        }

        return new Response(
            JSON.stringify({
                success: true,
            }),
            {
                status: 200,
                headers: {
                    ...corsHeaders,
                    "Content-Type": "application/json",
                },
            }
        );
    } catch (error) {
        console.error("Error interno:", error);

        return new Response(
            JSON.stringify({
                error: "Error interno del servidor",
            }),
            {
                status: 500,
                headers: {
                    ...corsHeaders,
                    "Content-Type": "application/json",
                },
            }
        );
    }
});