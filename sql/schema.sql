-- Ejecuta este script en Supabase: Panel izquierdo → SQL Editor → New query
-- Crea la tabla que va a guardar el registro de personas.

create table if not exists registros (
  id                bigint generated always as identity primary key,
  nombre            text not null,
  apellido_paterno  text not null,
  apellido_materno  text,
  edad              integer,
  fecha_nacimiento  text,   -- formato DD/MM/AAAA (texto para simplificar)
  entidad            text,
  estado_civil      text,
  correo            text,
  telefono          text,
  curp              text,
  genero            text,
  creado_en         timestamptz default now()
);

-- Índices útiles para búsqueda y filtros
create index if not exists idx_registros_entidad on registros (entidad);
create index if not exists idx_registros_genero on registros (genero);
create index if not exists idx_registros_correo on registros (correo);

-- Seguridad: activamos Row Level Security.
-- La API (en Vercel) usa la "service role key", que SIEMPRE puede
-- leer/escribir sin importar las políticas de abajo — la validación de
-- "¿quién puede escribir?" ya la hace el backend (requireAuth en
-- lib/supabase.js). Estas políticas son una segunda capa de seguridad,
-- por si alguna vez se llama a Supabase directo desde el navegador.
alter table registros enable row level security;

-- Cualquiera puede leer (la página pública "/" no requiere login).
create policy "Lectura publica" on registros
  for select using (true);

-- Solo usuarios con sesión iniciada (Supabase Auth) pueden escribir.
create policy "Crear solo autenticados" on registros
  for insert with check (auth.role() = 'authenticated');

create policy "Editar solo autenticados" on registros
  for update using (auth.role() = 'authenticated');

create policy "Borrar solo autenticados" on registros
  for delete using (auth.role() = 'authenticated');
