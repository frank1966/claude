// api/registros/[id].js
// GET    /api/registros/:id  -> obtener uno
// PUT    /api/registros/:id  -> actualizar (corregir errores)
// DELETE /api/registros/:id  -> eliminar

const { supabase, requireAuth } = require('../../lib/supabase');

module.exports = async (req, res) => {
  const { id } = req.query;

  if (req.method === 'GET') {
    // Lectura pública: no requiere sesión.
    const { data, error } = await supabase.from('registros').select('*').eq('id', id).single();
    if (error) return res.status(404).json({ error: 'Registro no encontrado' });
    return res.status(200).json(data);
  }

  // A partir de aquí (editar / borrar) se requiere sesión de admin.
  const user = await requireAuth(req);
  if (!user) return res.status(401).json({ error: 'No autorizado. Inicia sesión en /admin.' });

  if (req.method === 'PUT') {
    try {
      const cambios = { ...req.body };
      delete cambios.id; // el id nunca se sobreescribe
      const { data, error } = await supabase
        .from('registros')
        .update(cambios)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json(data);
    } catch (err) {
      return res.status(500).json({ error: 'Error guardando el registro', detalle: err.message });
    }
  }

  if (req.method === 'DELETE') {
    const { error } = await supabase.from('registros').delete().eq('id', id);
    if (error) return res.status(500).json({ error: 'Error eliminando', detalle: error.message });
    return res.status(200).json({ ok: true });
  }

  res.setHeader('Allow', 'GET, PUT, DELETE');
  return res.status(405).json({ error: 'Método no permitido' });
};
