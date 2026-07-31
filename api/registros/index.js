// api/registros/index.js
// GET  /api/registros?buscar=&entidad=&genero=&pagina=&porPagina=  -> listar
// POST /api/registros                                              -> crear

const { supabase, requireAuth } = require('../../lib/supabase');

module.exports = async (req, res) => {
  if (req.method === 'GET') {
    // Lectura pública: no requiere sesión.
    return listar(req, res);
  }
  if (req.method === 'POST') {
    // Escritura: solo usuarios autenticados (panel /admin).
    const user = await requireAuth(req);
    if (!user) return res.status(401).json({ error: 'No autorizado. Inicia sesión en /admin.' });
    return crear(req, res);
  }
  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Método no permitido' });
};

async function listar(req, res) {
  try {
    const { buscar, entidad, genero } = req.query;
    const pagina = parseInt(req.query.pagina) || 1;
    const porPagina = parseInt(req.query.porPagina) || 50;
    const desde = (pagina - 1) * porPagina;
    const hasta = desde + porPagina - 1;

    let query = supabase.from('registros').select('*', { count: 'exact' }).order('id', { ascending: true });

    if (entidad) query = query.eq('entidad', entidad);
    if (genero) query = query.eq('genero', genero);
    if (buscar) {
      // Busca coincidencias en varias columnas de texto a la vez
      const q = `%${buscar}%`;
      query = query.or(
        [
          `nombre.ilike.${q}`,
          `apellido_paterno.ilike.${q}`,
          `apellido_materno.ilike.${q}`,
          `correo.ilike.${q}`,
          `curp.ilike.${q}`,
          `entidad.ilike.${q}`,
          `telefono.ilike.${q}`,
        ].join(',')
      );
    }

    const { data, error, count } = await query.range(desde, hasta);
    if (error) throw error;

    res.status(200).json({ total: count, pagina, porPagina, datos: data });
  } catch (err) {
    res.status(500).json({ error: 'Error consultando registros', detalle: err.message });
  }
}

async function crear(req, res) {
  try {
    const nuevo = req.body;
    const { data, error } = await supabase.from('registros').insert(nuevo).select().single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ error: 'Error creando el registro', detalle: err.message });
  }
}
