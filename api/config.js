// api/config.js
// Devuelve la URL de Supabase y la ANON KEY (clave pública, diseñada
// para ser expuesta en el navegador) que el panel /admin necesita para
// iniciar sesión con Supabase Auth. La service_role key NUNCA se manda
// aquí — esa se queda solo en el backend (lib/supabase.js).

module.exports = (req, res) => {
  res.status(200).json({
    url: process.env.SUPABASE_URL,
    anonKey: process.env.SUPABASE_ANON_KEY,
  });
};
