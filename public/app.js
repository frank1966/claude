// app.js — vista PÚBLICA, solo lectura. No incluye crear/editar/borrar.

const API = '/api/registros';

let paginaActual = 1;
const porPagina = 50;
let totalRegistros = 0;

const cuerpoTabla = document.getElementById('cuerpoTabla');
const buscador = document.getElementById('buscador');
const filtroEntidad = document.getElementById('filtroEntidad');
const filtroGenero = document.getElementById('filtroGenero');
const infoPagina = document.getElementById('infoPagina');
const btnAnterior = document.getElementById('btnAnterior');
const btnSiguiente = document.getElementById('btnSiguiente');
const totalRegistrosEl = document.getElementById('totalRegistros');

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
    <tr>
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

cargarEntidades();
cargarRegistros();
