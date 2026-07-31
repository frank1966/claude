// public/admin/app.js — login (Supabase Auth) + CRUD protegido

const API = '/api/registros';

let supabaseClient = null;
let sesionActual = null;

let paginaActual = 1;
const porPagina = 50;
let totalRegistros = 0;
let modoModal = 'editar';

const pantallaLogin = document.getElementById('pantallaLogin');
const panelAdmin = document.getElementById('panelAdmin');
const formLogin = document.getElementById('formLogin');
const loginError = document.getElementById('loginError');
const correoSesion = document.getElementById('correoSesion');
const btnCerrarSesion = document.getElementById('btnCerrarSesion');

const cuerpoTabla = document.getElementById('cuerpoTabla');
const buscador = document.getElementById('buscador');
const filtroEntidad = document.getElementById('filtroEntidad');
const filtroGenero = document.getElementById('filtroGenero');
const infoPagina = document.getElementById('infoPagina');
const btnAnterior = document.getElementById('btnAnterior');
const btnSiguiente = document.getElementById('btnSiguiente');
const totalRegistrosEl = document.getElementById('totalRegistros');

const modalFondo = document.getElementById('modalFondo');
const modalTitulo = document.getElementById('modalTitulo');
const formRegistro = document.getElementById('formRegistro');
const btnNuevo = document.getElementById('btnNuevo');
const btnCancelar = document.getElementById('btnCancelar');
const toast = document.getElementById('toast');

function mostrarToast(msg, esError = false) {
  toast.textContent = msg;
  toast.classList.remove('oculto');
  toast.classList.toggle('error', esError);
  setTimeout(() => toast.classList.add('oculto'), 2500);
}

// ---------- Inicialización: obtener url/anonKey y armar cliente Supabase ----------
async function iniciar() {
  const res = await fetch('/api/config');
  const { url, anonKey } = await res.json();
  supabaseClient = window.supabase.createClient(url, anonKey);

  const { data: { session } } = await supabaseClient.auth.getSession();
  if (session) {
    entrarSesion(session);
  } else {
    mostrarLogin();
  }

  supabaseClient.auth.onAuthStateChange((_event, session) => {
    sesionActual = session;
  });
}

function mostrarLogin() {
  pantallaLogin.classList.remove('oculto');
  panelAdmin.classList.add('oculto');
}

function entrarSesion(session) {
  sesionActual = session;
  pantallaLogin.classList.add('oculto');
  panelAdmin.classList.remove('oculto');
  correoSesion.textContent = session.user.email;
  cargarEntidades();
  cargarRegistros();
}

formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.textContent = '';
  const correo = document.getElementById('loginCorreo').value;
  const password = document.getElementById('loginPassword').value;

  const { data, error } = await supabaseClient.auth.signInWithPassword({ email: correo, password });
  if (error) {
    loginError.textContent = 'Correo o contraseña incorrectos.';
    return;
  }
  entrarSesion(data.session);
});

btnCerrarSesion.addEventListener('click', async () => {
  await supabaseClient.auth.signOut();
  sesionActual = null;
  mostrarLogin();
});

// Helper: fetch autenticado, agrega el token de sesión en el header
async function fetchAutenticado(url, opciones = {}) {
  const headers = { ...(opciones.headers || {}) };
  if (sesionActual) {
    headers['Authorization'] = `Bearer ${sesionActual.access_token}`;
  }
  return fetch(url, { ...opciones, headers });
}

// ---------- Datos ----------

async function cargarEntidades() {
  const res = await fetch('/api/entidades');
  const entidades = await res.json();
  filtroEntidad.innerHTML = '<option value="">Todas las entidades</option>' +
    entidades.map(e => `<option value="${e}">${e}</option>`).join('');
}

async function cargarRegistros() {
  const params = new URLSearchParams({
    pagina: paginaActual,
    porPagina,
    buscar: buscador.value,
    entidad: filtroEntidad.value,
    genero: filtroGenero.value
  });

  const res = await fetch(`${API}?${params.toString()}`);
  const data = await res.json();

  totalRegistros = data.total;
  totalRegistrosEl.textContent = totalRegistros;
  renderizarTabla(data.datos);
  actualizarPaginacion();
}

function renderizarTabla(registros) {
  cuerpoTabla.innerHTML = registros.map(r => `
    <tr data-id="${r.id}">
      <td>${r.id}</td>
      <td>${r.nombre ?? ''}</td>
      <td>${r.apellido_paterno ?? ''}</td>
      <td>${r.apellido_materno ?? ''}</td>
      <td>${r.edad ?? ''}</td>
      <td>${r.fecha_nacimiento ?? ''}</td>
      <td>${r.entidad ?? ''}</td>
      <td>${r.estado_civil ?? ''}</td>
      <td>${r.correo ?? ''}</td>
      <td>${r.telefono ?? ''}</td>
      <td>${r.curp ?? ''}</td>
      <td>${r.genero ?? ''}</td>
      <td class="acciones-cell">
        <button class="btn btn-secundario" onclick="abrirEditar(${r.id})">✏️</button>
        <button class="btn btn-peligro" onclick="borrarRegistro(${r.id})">🗑️</button>
      </td>
    </tr>
  `).join('');
}

function actualizarPaginacion() {
  const totalPaginas = Math.max(1, Math.ceil(totalRegistros / porPagina));
  infoPagina.textContent = `Página ${paginaActual} de ${totalPaginas}`;
  btnAnterior.disabled = paginaActual <= 1;
  btnSiguiente.disabled = paginaActual >= totalPaginas;
}

btnAnterior.addEventListener('click', () => { paginaActual--; cargarRegistros(); });
btnSiguiente.addEventListener('click', () => { paginaActual++; cargarRegistros(); });

let debounceTimer;
buscador.addEventListener('input', () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => { paginaActual = 1; cargarRegistros(); }, 300);
});
filtroEntidad.addEventListener('change', () => { paginaActual = 1; cargarRegistros(); });
filtroGenero.addEventListener('change', () => { paginaActual = 1; cargarRegistros(); });

// ---------- Modal: crear / editar ----------

function abrirModal() { modalFondo.classList.remove('oculto'); }
function cerrarModal() { modalFondo.classList.add('oculto'); formRegistro.reset(); }

btnNuevo.addEventListener('click', () => {
  modoModal = 'nuevo';
  modalTitulo.textContent = 'Nuevo registro';
  formRegistro.reset();
  document.getElementById('f_id').value = '';
  abrirModal();
});

btnCancelar.addEventListener('click', cerrarModal);
modalFondo.addEventListener('click', (e) => { if (e.target === modalFondo) cerrarModal(); });

async function abrirEditar(id) {
  const res = await fetch(`${API}/${id}`);
  if (!res.ok) { mostrarToast('No se pudo cargar el registro', true); return; }
  const r = await res.json();

  modoModal = 'editar';
  modalTitulo.textContent = `Editar registro #${id}`;

  document.getElementById('f_id').value = r.id;
  document.getElementById('f_nombre').value = r.nombre ?? '';
  document.getElementById('f_paterno').value = r.apellido_paterno ?? '';
  document.getElementById('f_materno').value = r.apellido_materno ?? '';
  document.getElementById('f_edad').value = r.edad ?? '';
  document.getElementById('f_fecha').value = r.fecha_nacimiento ?? '';
  document.getElementById('f_entidad').value = r.entidad ?? '';
  document.getElementById('f_civil').value = r.estado_civil ?? '';
  document.getElementById('f_correo').value = r.correo ?? '';
  document.getElementById('f_telefono').value = r.telefono ?? '';
  document.getElementById('f_curp').value = r.curp ?? '';
  document.getElementById('f_genero').value = r.genero ?? 'Masculino';

  abrirModal();
}

formRegistro.addEventListener('submit', async (e) => {
  e.preventDefault();

  const payload = {
    nombre: document.getElementById('f_nombre').value,
    apellido_paterno: document.getElementById('f_paterno').value,
    apellido_materno: document.getElementById('f_materno').value,
    edad: parseInt(document.getElementById('f_edad').value) || null,
    fecha_nacimiento: document.getElementById('f_fecha').value,
    entidad: document.getElementById('f_entidad').value,
    estado_civil: document.getElementById('f_civil').value,
    correo: document.getElementById('f_correo').value,
    telefono: document.getElementById('f_telefono').value,
    curp: document.getElementById('f_curp').value,
    genero: document.getElementById('f_genero').value
  };

  try {
    let res;
    if (modoModal === 'nuevo') {
      res = await fetchAutenticado(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } else {
      const id = document.getElementById('f_id').value;
      res = await fetchAutenticado(`${API}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    if (res.status === 401) { mostrarToast('Tu sesión expiró, vuelve a iniciar sesión', true); mostrarLogin(); return; }
    if (!res.ok) throw new Error('No se pudo guardar');

    mostrarToast(modoModal === 'nuevo' ? 'Registro creado correctamente' : 'Registro actualizado correctamente');
    cerrarModal();
    cargarRegistros();
  } catch (err) {
    mostrarToast(err.message, true);
  }
});

async function borrarRegistro(id) {
  if (!confirm(`¿Eliminar el registro #${id}? Esta acción no se puede deshacer.`)) return;
  const res = await fetchAutenticado(`${API}/${id}`, { method: 'DELETE' });
  if (res.status === 401) { mostrarToast('Tu sesión expiró, vuelve a iniciar sesión', true); mostrarLogin(); return; }
  if (!res.ok) { mostrarToast('No se pudo eliminar', true); return; }
  mostrarToast('Registro eliminado');
  cargarRegistros();
}

window.abrirEditar = abrirEditar;
window.borrarRegistro = borrarRegistro;

iniciar();
