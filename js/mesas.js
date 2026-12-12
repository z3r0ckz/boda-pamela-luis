// =====================================================================
//  Panel: acomodo de mesas (control interno, los invitados no lo ven)
// =====================================================================
import { CONFIG } from './config.js';
import { admin, slugify } from './data.js';
import { icon } from './icons.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lugaresTxt = (n) => `${n} ${n === 1 ? 'lugar' : 'lugares'}`;
const libresTxt = (n) => `${lugaresTxt(n)} ${n === 1 ? 'libre' : 'libres'}`;
const personasTxt = (n) => `${n} ${n === 1 ? 'persona' : 'personas'}`;
const ninosTxt = (n) => `${n} ${n === 1 ? 'niño' : 'niños'}`;
const suma = (lista) => lista.reduce((n, a) => n + a.lugares, 0);
const porNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es');

let state, toast, recargar;
const vista = { filtro: 'todas', q: '', mesa: null, original: null, confirmarBorrado: false };

// ---------------------------------------------------------------------
//  Cuentas
// ---------------------------------------------------------------------

/** Lugares que necesita una familia: los confirmados, o todos sus boletos si aún no responde. */
function necesarios(r) {
  if (r.estado === 'asiste') return r.boletos_confirmados;
  return r.estado === 'no_asiste' ? 0 : r.boletos;
}
const necesariosNinos = (r) => (r.estado === 'asiste' ? r.ninos_confirmados : r.estado === 'no_asiste' ? 0 : r.ninos) || 0;
const asientosDe = (id) => state.asientos.filter((a) => a.invitacion_id === id);
const asientosEn = (id) => state.asientos.filter((a) => a.mesa_id === id);
const asiento = (mesaId, invId) => state.asientos.find((a) => a.mesa_id === mesaId && a.invitacion_id === invId);
const pendientes = (r) => necesarios(r) - suma(asientosDe(r.id));
const ocupados = (m) => suma(asientosEn(m.id));
const libres = (m) => m.capacidad - ocupados(m);
const familia = (id) => state.rows.find((r) => r.id === id);
const mesaPorId = (id) => state.mesas.find((m) => m.id === id);
const nombreMesa = (m) => `Mesa ${m.numero}${m.nombre ? ` (${m.nombre})` : ''}`;

/**
 * Niños de una familia en cada mesa (Map mesa_id -> cantidad). Parte de lo guardado y lo
 * ajusta si después cambiaron los boletos de niño o la respuesta de la familia.
 */
function repartoNinos(r) {
  const lista = asientosDe(r.id);
  let quedan = necesariosNinos(r);
  const reparto = new Map(lista.map((a) => {
    const n = Math.min(a.ninos || 0, a.lugares, quedan);
    quedan -= n;
    return [a.mesa_id, n];
  }));
  // Los niños que no caben entre quienes faltan por sentar ya están en alguna de sus mesas
  let faltan = quedan - Math.max(0, pendientes(r));
  lista.forEach((a) => {
    const n = Math.min(Math.max(0, faltan), a.lugares - reparto.get(a.mesa_id));
    reparto.set(a.mesa_id, reparto.get(a.mesa_id) + n);
    faltan -= n;
  });
  return reparto;
}
const ninosEn = (a) => { const r = familia(a.invitacion_id); return r ? repartoNinos(r).get(a.mesa_id) || 0 : 0; };
const sumaNinos = (lista) => lista.reduce((n, a) => n + ninosEn(a), 0);
const ninosPendientes = (r) => Math.max(0, necesariosNinos(r) - sumaNinos(asientosDe(r.id)));
const tipo = (m) => (ocupados(m) === 0 ? 'vacias' : libres(m) > 0 ? 'lugar' : 'llenas');

/** Texto con las mesas de una familia, por ejemplo "Mesa 4" o "Mesas 4 y 5". */
export function mesasTxt(invId) {
  const nums = asientosDe(invId).map((a) => mesaPorId(a.mesa_id)?.numero).filter(Boolean).sort((a, b) => a - b);
  if (!nums.length) return '';
  return nums.length === 1 ? `Mesa ${nums[0]}` : `Mesas ${nums.slice(0, -1).join(', ')} y ${nums.at(-1)}`;
}

/** Filas para la hoja "Mesas" del Excel. */
export function filasMesas() {
  return state.mesas.flatMap((m) => {
    const base = { 'Mesa': m.numero, 'Nombre': m.nombre || '', 'Capacidad': m.capacidad, 'Ocupados': ocupados(m), 'Libres': libres(m) };
    const gente = asientosEn(m.id);
    if (!gente.length) return [{ ...base, 'Familia o invitado': '', 'Lugares': '', 'Niños': '' }];
    return gente.map((a) => ({ ...base, 'Familia o invitado': familia(a.invitacion_id)?.nombre || '', 'Lugares': a.lugares, 'Niños': ninosEn(a) }));
  });
}

// ---------------------------------------------------------------------
//  Render
// ---------------------------------------------------------------------
export function renderMesas() {
  const error = state.mesasError;
  $('#mesas-error').hidden = !error;
  $('#mesas-contenido').hidden = !!error;
  if (error) {
    $('#mesas-error').innerHTML = `<strong>Las mesas no están disponibles</strong><p>${esc(error)}</p>`;
    return;
  }

  const total = state.mesas.reduce((n, m) => n + m.capacidad, 0);
  const usados = suma(state.asientos);
  const porFiltro = { todas: state.mesas.length, vacias: 0, lugar: 0, llenas: 0 };
  state.mesas.forEach((m) => { porFiltro[tipo(m)]++; });
  const sinMesa = state.rows.filter((r) => pendientes(r) > 0);
  const personasSinMesa = sinMesa.reduce((n, r) => n + pendientes(r), 0);
  const faltan = personasSinMesa - (total - usados);

  $('#ms-usados').textContent = usados;
  $('#ms-total').textContent = total;
  $('#ms-mesas').textContent = porFiltro.todas;
  $('#ms-vacias').textContent = porFiltro.vacias;
  $('#ms-libres').textContent = total - usados;
  $('#ms-sin').textContent = personasSinMesa;
  $('#ms-barra').style.width = `${total ? (usados / total) * 100 : 0}%`;
  $('#ms-aviso').textContent = faltan > 0 ? `${faltan === 1 ? 'Falta' : 'Faltan'} ${lugaresTxt(faltan)} para sentar a todos. Agrega mesas o revisa la lista.` : '';
  Object.entries(porFiltro).forEach(([k, v]) => { $(`[data-mc=${k}]`).textContent = v; });

  renderSinMesa(sinMesa);
  renderTarjetas();
}

function renderSinMesa(lista) {
  const q = slugify(vista.q);
  const orden = (r) => (r.estado === 'asiste' ? 0 : 1);
  const filas = lista.filter((r) => !q || slugify(r.nombre).includes(q))
    .sort((a, b) => orden(a) - orden(b) || porNombre(a, b));
  const vacio = lista.length ? 'Nadie coincide con la búsqueda.' : state.rows.length ? 'Todos tienen mesa.' : 'Primero agrega invitaciones.';
  $('#sin-mesa').innerHTML = filas.map((r) => `
    <li>
      <button type="button" data-sentar="${esc(r.id)}">
        <span class="sin__nombre">${esc(r.nombre)}</span>
        <span class="sin__info">${personasTxt(pendientes(r))}${ninosPendientes(r) ? `, <span class="nino">${ninosTxt(ninosPendientes(r))}</span>` : ''}${r.estado === 'asiste' ? '' : ', sin responder'}</span>
      </button>
    </li>`).join('') || `<li class="sin__vacio">${vacio}</li>`;
}

function renderTarjetas() {
  const q = slugify(vista.q);
  const coincide = (m) => !q || slugify(nombreMesa(m)).includes(q)
    || asientosEn(m.id).some((a) => slugify(familia(a.invitacion_id)?.nombre || '').includes(q));
  const visibles = state.mesas.filter((m) => (vista.filtro === 'todas' || tipo(m) === vista.filtro) && coincide(m));
  const vacio = state.mesas.length ? 'Ninguna mesa coincide con la búsqueda o el filtro.' : 'Aún no hay mesas. Usa “Agregar mesas” para empezar.';
  $('#mesas-grid').innerHTML = visibles.map(tarjeta).join('') || `<div class="empty"><p>${vacio}</p></div>`;
}

function tarjeta(m) {
  const gente = asientosEn(m.id).map((a) => ({ a, r: familia(a.invitacion_id) })).filter((x) => x.r)
    .sort((x, y) => porNombre(x.r, y.r));
  const n = libres(m), usados = ocupados(m);
  const ninos = sumaNinos(gente.map(({ a }) => a));
  const firmes = gente.filter(({ r }) => r.estado === 'asiste').map(({ a }) => a);
  const ninosFirmes = sumaNinos(firmes);
  // Primero los confirmados y luego los que faltan por responder; los niños van en azul
  const puntos = [
    ['is-si', suma(firmes) - ninosFirmes], ['is-nino', ninosFirmes],
    ['is-pend', usados - suma(firmes) - (ninos - ninosFirmes)], ['is-nino-pend', ninos - ninosFirmes], ['', n],
  ].map(([clase, veces]) => `<i class="${clase}"></i>`.repeat(Math.max(0, veces))).join('');
  const cupoTxt = n === 0 ? 'Llena' : usados === 0 ? `Vacía, ${libresTxt(n)}` : libresTxt(n);
  return `
    <article class="mesa" data-mesa="${esc(m.id)}" aria-label="${esc(nombreMesa(m))}">
      <header class="mesa__head">
        <div>
          <h3>Mesa ${m.numero}</h3>
          ${m.nombre ? `<p>${esc(m.nombre)}</p>` : ''}
        </div>
        <button class="icon-btn" type="button" data-editar-mesa title="Editar mesa" aria-label="Editar mesa ${m.numero}">${icon('pencil-simple')}</button>
      </header>
      <div class="mesa__puntos" aria-hidden="true">${puntos}</div>
      <p class="mesa__cupo">${cupoTxt}${ninos ? `, <span class="nino">${ninosTxt(ninos)}</span>` : ''}</p>
      <ul class="mesa__gente">${gente.map(({ a, r }) => {
        const sobran = -pendientes(r);
        const nota = r.estado === 'no_asiste' ? 'No asistirán' : sobran > 0 ? `Sobran ${sobran}` : r.estado === 'pendiente' ? 'Sin responder' : '';
        const peques = ninosEn(a);
        return `<li><button type="button" data-asiento="${esc(r.id)}" title="Cambiar o quitar">
          <span>${esc(r.nombre)}${peques ? `<small class="nino">${ninosTxt(peques)}</small>` : ''}${nota ? `<small class="${sobran > 0 ? 'is-alerta' : ''}">${nota}</small>` : ''}</span>
          <b>${a.lugares}</b></button></li>`;
      }).join('')}</ul>
      ${n > 0 ? `<button class="btn btn--quiet btn--sm mesa__add" type="button" data-agregar>${icon('plus')}Sentar aquí</button>` : ''}
    </article>`;
}

// ---------------------------------------------------------------------
//  Sentar, mover o quitar a una familia
// ---------------------------------------------------------------------
function abrirAsiento({ mesaId = '', invId = '', original = null }) {
  const opciones = original ? [familia(invId)] : state.rows.filter((r) => pendientes(r) > 0).sort(porNombre);
  if (!opciones.length) { toast('Todas las familias ya tienen mesa'); return; }

  vista.original = original;
  const f = $('#form-asiento');
  $('#asiento-error').textContent = '';
  $('#dlg-asiento-t').textContent = original ? 'Cambiar de lugar' : 'Sentar invitados';
  $('#asiento-ok').textContent = original ? 'Guardar cambios' : 'Sentar';
  $('#asiento-quitar').hidden = !original;
  f.familia.innerHTML = (original ? '' : '<option value="">Elige una familia</option>') + opciones.map((r) =>
    `<option value="${esc(r.id)}">${esc(r.nombre)}: ${personasTxt(original ? original.lugares : pendientes(r))}${r.estado === 'pendiente' ? ' (sin responder)' : ''}</option>`).join('');
  f.familia.value = invId;
  f.familia.disabled = !!original;
  pintarMesas(mesaId);
  sugerirLugares();
  $('#dlg-asiento').showModal();
  (invId ? f.mesa : f.familia).focus();
}

// Al mover a una familia, los lugares que ya ocupa cuentan como disponibles
const cupo = (m) => libres(m) + (vista.original?.mesa_id === m.id ? vista.original.lugares : 0);
function porSentar() {
  const r = familia($('#form-asiento').familia.value);
  return r ? Math.max(0, pendientes(r) + (vista.original?.lugares || 0)) : 0;
}
function maximo() {
  const m = mesaPorId($('#form-asiento').mesa.value);
  return Math.min(porSentar(), m ? cupo(m) : Infinity);
}

// Los niños que faltan por sentar, contando los que ya están en el lugar que se edita
function ninosPorSentar() {
  const r = familia($('#form-asiento').familia.value);
  if (!r) return 0;
  return Math.min(porSentar(), ninosPendientes(r) + (vista.original ? ninosEn(vista.original) : 0));
}
/** Entre cuántos y cuántos de esos lugares pueden ser de niño. */
function rangoNinos(lugares) {
  const ninos = ninosPorSentar();
  return [Math.max(0, lugares - (porSentar() - ninos)), Math.min(ninos, lugares)];
}

function sugerirNinos() {
  const f = $('#form-asiento');
  const lugares = parseInt(f.lugares.value, 10) || 0, o = vista.original;
  const [min, max] = rangoNinos(lugares);
  f.ninos.min = min; f.ninos.max = max;
  // Si la familia se divide, se propone que los niños queden con al menos un adulto
  const sugeridos = o && o.lugares === lugares ? ninosEn(o) : lugares - 1;
  f.ninos.value = Math.max(min, Math.min(max, sugeridos));
  $('#fld-asiento-ninos').hidden = min >= max;
}

function pintarMesas(valor) {
  const n = porSentar();
  const select = $('#form-asiento').mesa;
  select.innerHTML = '<option value="">Elige una mesa</option>' + state.mesas.map((m) => {
    const c = cupo(m);
    const texto = c === 0 ? 'llena' : c < n ? `solo ${libresTxt(c)}` : libresTxt(c);
    return `<option value="${esc(m.id)}" ${c === 0 ? 'disabled' : ''}>${esc(nombreMesa(m))}: ${texto}</option>`;
  }).join('');
  select.value = valor;
}

function sugerirLugares() {
  const f = $('#form-asiento');
  const max = maximo(), total = porSentar(), quedan = total - max;
  f.lugares.max = max;
  f.lugares.value = max || '';
  sugerirNinos();
  $('#asiento-nota').textContent = !f.familia.value ? ''
    : total === 0 ? 'Esta familia ya no necesita lugares. Puedes quitarla de la mesa.'
      : quedan > 0 ? `En esta mesa no caben todos: ${personasTxt(quedan)} ${quedan === 1 ? 'quedará' : 'quedarán'} por sentar.` : '';
  $('#asiento-ok').disabled = !!f.familia.value && total === 0;
}

async function guardarAsiento(e) {
  e.preventDefault();
  const f = $('#form-asiento');
  const invId = f.familia.value, mesaId = f.mesa.value, n = parseInt(f.lugares.value, 10), max = maximo();
  const error = !invId ? 'Elige una familia.' : !mesaId ? 'Elige una mesa.'
    : !(n >= 1 && n <= max) ? `Usa un número entre 1 y ${max}.` : '';
  const [min, tope] = rangoNinos(n);
  const ninos = f.ninos.value.trim() === '' ? NaN : Number(f.ninos.value);
  const errorNinos = !error && !(Number.isInteger(ninos) && ninos >= min && ninos <= tope) ? `Los niños en esta mesa deben ser entre ${min} y ${tope}.` : '';
  $('#asiento-error').textContent = error || errorNinos;
  if (error || errorNinos) return;
  const o = vista.original;
  const mismaMesa = o?.mesa_id === mesaId;
  const previo = mismaMesa ? null : asiento(mesaId, invId);
  const yaAhi = previo?.lugares || 0;
  // Sin la columna en Supabase no se manda nada de niños
  const totalNinos = 'ninos' in familia(invId) ? ninos + (previo ? ninosEn(previo) : 0) : undefined;
  await ejecutar($('#asiento-ok'), $('#asiento-error'), async () => {
    await admin.setAsiento(mesaId, invId, yaAhi + n, totalNinos);
    if (o && !mismaMesa) await admin.setAsiento(o.mesa_id, invId, 0);
    $('#dlg-asiento').close();
    toast(`${familia(invId).nombre}: ${lugaresTxt(n)} en la mesa ${mesaPorId(mesaId).numero}`);
  });
}

async function quitarAsiento() {
  const o = vista.original;
  await ejecutar($('#asiento-quitar'), $('#asiento-error'), async () => {
    await admin.setAsiento(o.mesa_id, o.invitacion_id, 0);
    $('#dlg-asiento').close();
    toast(`${familia(o.invitacion_id).nombre} ya no está en la mesa ${mesaPorId(o.mesa_id).numero}`);
  });
}

// ---------------------------------------------------------------------
//  Agregar, editar o quitar mesas
// ---------------------------------------------------------------------

/** Los siguientes números libres; si se quitó la mesa 5, se vuelve a usar. */
function numerosNuevos(cuantas) {
  const usados = new Set(state.mesas.map((m) => m.numero));
  const nums = [];
  for (let n = 1; nums.length < cuantas; n++) if (!usados.has(n)) nums.push(n);
  return nums;
}

function notaNuevas() {
  const n = parseInt($('#form-mesas').cantidad.value, 10);
  if (!(n >= 1 && n <= 50)) { $('#mesas-nota').textContent = ''; return; }
  const nums = numerosNuevos(n);
  $('#mesas-nota').textContent = n === 1 ? `Se agregará la mesa ${nums[0]}.`
    : n <= 6 ? `Se agregarán las mesas ${nums.slice(0, -1).join(', ')} y ${nums.at(-1)}.` : `Se agregarán ${n} mesas.`;
}

async function agregarMesas(e) {
  e.preventDefault();
  const f = $('#form-mesas');
  const n = parseInt(f.cantidad.value, 10), capacidad = parseInt(f.capacidad.value, 10);
  const error = !(n >= 1 && n <= 50) ? 'Agrega entre 1 y 50 mesas.'
    : !(capacidad >= 1 && capacidad <= 50) ? 'Usa entre 1 y 50 personas por mesa.' : '';
  $('#mesas-form-error').textContent = error;
  if (error) return;
  await ejecutar($('#mesas-ok'), $('#mesas-form-error'), async () => {
    await admin.createMesas(numerosNuevos(n).map((numero) => ({ numero, capacidad })));
    $('#dlg-mesas').close();
    toast(n === 1 ? 'Mesa agregada' : `${n} mesas agregadas`);
  });
}

function abrirMesa(m) {
  vista.mesa = m;
  vista.confirmarBorrado = false;
  const f = $('#form-mesa');
  $('#dlg-mesa-t').textContent = `Mesa ${m.numero}`;
  f.nombre.value = m.nombre || '';
  f.capacidad.value = m.capacidad;
  $('#mesa-error').textContent = '';
  $('#mesa-quitar').textContent = 'Quitar mesa';
  $('#dlg-mesa').showModal();
}

async function guardarMesa(e) {
  e.preventDefault();
  const f = $('#form-mesa');
  const m = vista.mesa, capacidad = parseInt(f.capacidad.value, 10), usados = ocupados(m);
  const error = !(capacidad >= 1 && capacidad <= 50) ? 'Usa un número entre 1 y 50.'
    : capacidad < usados ? `Ya hay ${personasTxt(usados)} en esta mesa. Mueve a alguien antes de reducirla.` : '';
  $('#mesa-error').textContent = error;
  if (error) return;
  await ejecutar($('#mesa-ok'), $('#mesa-error'), async () => {
    await admin.updateMesa(m.id, { nombre: f.nombre.value, capacidad });
    $('#dlg-mesa').close();
    toast('Cambios guardados');
  });
}

async function quitarMesa() {
  const m = vista.mesa, usados = ocupados(m);
  if (usados > 0 && !vista.confirmarBorrado) {
    vista.confirmarBorrado = true;
    $('#mesa-error').textContent = `${personasTxt(usados)} ${usados === 1 ? 'quedará' : 'quedarán'} sin mesa. Sus invitaciones no se borran.`;
    $('#mesa-quitar').textContent = 'Sí, quitar mesa';
    return;
  }
  await ejecutar($('#mesa-quitar'), $('#mesa-error'), async () => {
    await admin.removeMesa(m.id);
    $('#dlg-mesa').close();
    toast(`Mesa ${m.numero} eliminada`, 'trash');
  });
}

/** Bloquea el botón, ejecuta, recarga y muestra el error en el diálogo si algo falla. */
async function ejecutar(boton, error, accion) {
  boton.disabled = true;
  error.textContent = '';
  try { await accion(); } catch (ex) { error.textContent = ex.message; }
  await recargar();
  boton.disabled = false;
}

// ---------------------------------------------------------------------
//  Arranque
// ---------------------------------------------------------------------
export function iniciarMesas(ctx) {
  ({ state, toast, recargar } = ctx);
  $('#btn-mesas').innerHTML = `${icon('plus')}Agregar mesas`;
  $('#ico-buscar-mesas').outerHTML = icon('magnifying-glass');

  $('#buscar-mesas').addEventListener('input', (e) => { vista.q = e.target.value; renderMesas(); });
  $('#filtros-mesas').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-m]');
    if (!b) return;
    vista.filtro = b.dataset.m;
    $$('#filtros-mesas button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderTarjetas();
  });

  $('#sin-mesa').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sentar]');
    if (b) abrirAsiento({ invId: b.dataset.sentar });
  });
  $('#mesas-grid').addEventListener('click', (e) => {
    const mesaId = e.target.closest('[data-mesa]')?.dataset.mesa;
    if (!mesaId) return;
    const a = e.target.closest('[data-asiento]');
    if (a) abrirAsiento({ mesaId, invId: a.dataset.asiento, original: asiento(mesaId, a.dataset.asiento) });
    else if (e.target.closest('[data-agregar]')) abrirAsiento({ mesaId });
    else if (e.target.closest('[data-editar-mesa]')) abrirMesa(mesaPorId(mesaId));
  });

  const f = $('#form-asiento');
  f.addEventListener('submit', guardarAsiento);
  f.familia.addEventListener('change', () => { pintarMesas(f.mesa.value); sugerirLugares(); });
  f.mesa.addEventListener('change', sugerirLugares);
  f.lugares.addEventListener('input', sugerirNinos);
  $('#asiento-quitar').addEventListener('click', quitarAsiento);

  $('#btn-mesas').addEventListener('click', () => {
    const fm = $('#form-mesas');
    fm.cantidad.value = 1;
    fm.capacidad.value = CONFIG.personasPorMesa;
    $('#mesas-form-error').textContent = '';
    notaNuevas();
    $('#dlg-mesas').showModal();
  });
  $('#form-mesas').addEventListener('submit', agregarMesas);
  $('#form-mesas').cantidad.addEventListener('input', notaNuevas);
  $('#form-mesa').addEventListener('submit', guardarMesa);
  $('#mesa-quitar').addEventListener('click', quitarMesa);
}
