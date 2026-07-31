// lib/supabase.js
// Cliente de Supabase para uso EXCLUSIVO del backend (funciones serverless).
// Usa la "service role key", que tiene permisos completos y nunca debe
// exponerse al navegador — por eso solo vive en variables de entorno de
// Vercel, no en el código del frontend.

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.warn(
    'Faltan las variables de entorno SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY. ' +
    'Configúralas en el dashboard de Vercel (Settings → Environment Variables).'
  );
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Alias explícito: este cliente usa la service_role key y tiene acceso
// total a la base de datos, sin pasar por RLS. Por eso cada función que
// escribe datos (POST/PUT/DELETE) debe llamar a requireAuth() primero.
const supabaseAdmin = supabase;

/**
 * Verifica el token de sesión que manda el frontend (header
 * "Authorization: Bearer <token>", generado por Supabase Auth al
 * iniciar sesión en /admin). Devuelve el usuario si el token es válido,
 * o null si no hay token, es inválido o expiró.
 */
async function requireAuth(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return null;

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

module.exports = { supabase, supabaseAdmin, requireAuth };
