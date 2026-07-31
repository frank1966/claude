// api/entidades.js
// GET /api/entidades -> lista de entidades distintas (para el filtro del frontend)

const { supabase } = require('../lib/supabase');

module.exports = async (req, res) => {
  try {
    const { data, error } = await supabase.from('registros').select('entidad');
    if (error) throw error;
    const entidades = [...new Set(data.map((r) => r.entidad).filter(Boolean))].sort();
    res.status(200).json(entidades);
  } catch (err) {
    res.status(500).json({ error: 'Error obteniendo entidades', detalle: err.message });
  }
};
