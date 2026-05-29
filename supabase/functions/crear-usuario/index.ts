import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  // Manejo CORS
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  try {
    // Ver variables
    console.log(
      "SUPABASE_URL:",
      Deno.env.get("SUPABASE_URL")
    );

    console.log(
      "SERVICE_ROLE:",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
    );

    // Obtener body
    const body = await req.json();

    console.log("BODY:", body);

    const {
      nombre,
      email,
      password,
      rol,
      sucursal_id,
    } = body;

    // Cliente admin
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Crear usuario auth
    const {
      data: authData,
      error: authError,
    } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    console.log("AUTH DATA:", authData);
    console.log("AUTH ERROR:", authError);

    if (authError) {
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

    // Insertar en tabla usuarios
    const { error: userError } = await supabase
      .from("usuarios")
      .insert({
        id: authData.user.id,
        nombre,
        email,
        rol,
        sucursal_id,
        activo: true,
      });

    console.log("USER ERROR:", userError);

    if (userError) {
      return new Response(
        JSON.stringify({
          error: userError.message,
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
        message: "Usuario creado correctamente",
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
    console.log("CATCH ERROR:", error);

    return new Response(
      JSON.stringify({
        error: error instanceof Error
          ? error.message
          : "Error interno del servidor",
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