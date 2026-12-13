// =====================================================================
//  Invitación: render de contenido, cuenta regresiva y confirmación
// =====================================================================
import { CONFIG } from './config.js';
import { getInvitation, submitRsvp, isDemo, fechaPasada, fechaTexto, detalleNinos } from './data.js';
import { icon } from './icons.js';
import { iniciarMusica } from './musica.js';
import { ARTE, noviosCorazon, marcoOndulado, guirnalda, ramita, dibujar, observarDibujos, asomar, celebrar, corazonPath } from './ilustraciones.js';

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const get = (obj, path) => path.split('.').reduce((o, k) => (o ? o[k] : undefined), obj);

const params = new URLSearchParams(location.search);
const slug = (params.get('id') || '').trim().toLowerCase();
let familia = ''; // nombre de la invitación, cuando ya cargó

// ---------------------------------------------------------------------
//  Contenido fijo desde config.js
// ---------------------------------------------------------------------
function renderStatic() {
  document.querySelectorAll('[data-bind]').forEach((el) => {
    const v = get(CONFIG, el.dataset.bind);
    if (v) el.textContent = v;
  });
  document.title = `${CONFIG.novia} & ${CONFIG.novio} | ${CONFIG.fechaTexto.replace(/^\S+\s/, '')}`;

  // Encabezado: los novios detrás de un corazón, que se dibujan al cargar
  const novios = $('#novios');
  novios.innerHTML = noviosCorazon();
  dibujar(novios.querySelector('svg'), { retraso: 100, total: 1600 });

  // Marco ondulado de la cuenta regresiva, ajustado al tamaño real
  const marco = $('#marco');
  const pintarMarco = () => {
    const { width, height } = marco.getBoundingClientRect();
    if (!width) return;
    const yaDibujado = marco.querySelector('svg')?.dataset.ready;
    marco.innerHTML = marcoOndulado(Math.round(width), Math.round(height));
    if (yaDibujado) marco.querySelector('svg').removeAttribute('data-draw');
  };
  pintarMarco();
  let anchoPrevio = marco.getBoundingClientRect().width;
  new ResizeObserver(() => {
    const w = marco.getBoundingClientRect().width;
    if (Math.abs(w - anchoPrevio) > 2) { anchoPrevio = w; marco.querySelector('svg').dataset.ready = '1'; pintarMarco(); }
  }).observe(marco);

  $('#guirnalda').innerHTML = guirnalda();
  $('#guirnalda-programa').innerHTML = guirnalda();
  $('#ramita-eventos').innerHTML = ramita();
  pintarFechaLimite();
  $('#arte-sobre').innerHTML = ARTE.sobre();
  $('#arte-cierre').innerHTML = ARTE.corazon();

  const evento = (e, arte) => `
    <div class="event__art">${ARTE[arte]()}</div>
    <h3>${esc(e.titulo)}</h3>
    <p class="event__time">${esc(e.hora)}</p>
    <p class="event__place">${esc(e.lugar)}</p>
    <p class="event__zone">${esc(e.zona)}</p>
    <a class="btn btn--soft" href="${esc(e.mapa)}" target="_blank" rel="noopener">${icon('map-pin')}Cómo llegar</a>`;
  $('#ev-ceremonia').innerHTML = evento(CONFIG.ceremonia, 'iglesia');
  $('#ev-recepcion').innerHTML = evento(CONFIG.recepcion, 'copas');

  const cal = $('#btn-calendario');
  cal.innerHTML = `${icon('calendar-plus')}Agregar al calendario`;
  cal.addEventListener('click', descargarCalendario);

  const corazonLleno = `<svg class="timeline__heart" viewBox="-12 -10 24 22" aria-hidden="true"><path d="${corazonPath(0, 0, 1)}" fill="currentColor"/></svg>`;
  if (CONFIG.mostrarItinerario && CONFIG.itinerario?.length) {
    $('#lista-itinerario').innerHTML = CONFIG.itinerario.map((it) => `
      <li data-reveal>
        <span class="timeline__art">${(ARTE[it.icono] || ARTE.corazon)()}</span>
        ${corazonLleno}
        <span class="timeline__text">
          <span class="timeline__time">${esc(it.hora)}</span>
          <span class="timeline__what">${esc(it.actividad)}</span>
        </span>
      </li>`).join('');
  } else {
    $('#itinerario').remove();
  }

  if (CONFIG.foto?.mostrar) {
    const img = $('#foto img');
    img.src = CONFIG.foto.archivo;
    img.alt = CONFIG.foto.descripcion;
    $('#foto').hidden = false;
  }

  if (CONFIG.musica?.mostrar) iniciarMusica($('#btn-musica'), CONFIG.musica);

  if (CONFIG.perrito?.mostrar) {
    const perrito = $('#perrito');
    $('#arte-perrito').innerHTML = ARTE.perrito();
    perrito.hidden = false;
    asomar(perrito);
  }

  $('#ramita-regalos').innerHTML = ramita();
  $('#arte-regalo').innerHTML = ARTE.regalo();
  const { amazon } = CONFIG.regalos;
  if (amazon?.enlace) {
    const enlace = $('#enlace-amazon');
    enlace.href = amazon.enlace;
    enlace.textContent = amazon.texto;
    enlace.hidden = false;
  }

  const padres = (CONFIG.padres?.lista || []).filter((p) => p.nombres?.length);
  if (CONFIG.padres?.mostrar && padres.length) {
    $('#lista-padres').innerHTML = padres.map((p) => `
      <li>
        <h3>${esc(p.de)}</h3>
        <p>${p.nombres.map((n) => `<span>${esc(n)}</span>`).join('')}</p>
      </li>`).join('');
    $('#padres').hidden = false;
  }

  const conNombre = (CONFIG.padrinos?.lista || []).filter((p) => p.nombres?.length);
  if (CONFIG.padrinos?.mostrar && conNombre.length) {
    $('#ramita-padrinos').innerHTML = ramita();
    $('#lista-padrinos').innerHTML = conNombre.map((p) => `
      <li>
        <span class="padrinos__art">${(ARTE[p.icono] || ARTE.corazon)()}</span>
        <h3>${esc(p.de)}</h3>
        <p>${p.nombres.map((n) => `<span>${esc(n)}</span>`).join('')}</p>
      </li>`).join('');
    $('#padrinos').hidden = false;
  }

  const { imagenCierre } = CONFIG;
  if (imagenCierre?.mostrar && imagenCierre.archivo) {
    const img = $('#imagen-cierre');
    img.src = imagenCierre.archivo;
    img.alt = imagenCierre.descripcion || '';
    img.hidden = false;
  }

  const { vestimenta } = CONFIG;
  if (vestimenta?.mostrar) {
    $('#ramita-vestimenta').innerHTML = ramita();
    $('#arte-vestimenta').innerHTML = ARTE.vestimenta();
    $('#paleta').innerHTML = (vestimenta.paleta || []).map((c) => `<li><span style="background:${esc(c.color)}"></span>${esc(c.nombre)}</li>`).join('');
    $('#vestimenta').hidden = false;
  }

  // El enlace se arma al tocar el botón, para que el número no aparezca en la página
  const { contacto } = CONFIG;
  if (contacto?.whatsapp) {
    const btn = $('#btn-contacto');
    btn.innerHTML = `${icon('whatsapp-logo')}${esc(contacto.texto)}`;
    btn.addEventListener('click', () => {
      const mensaje = familia ? contacto.mensaje.replace('{familia}', () => familia) : contacto.mensajeSinNombre;
      window.open(`https://wa.me/${contacto.whatsapp}?text=${encodeURIComponent(mensaje)}`, '_blank', 'noopener');
    });
    $('#contacto').hidden = false;
  }

  observarDibujos();
}

// ---------------------------------------------------------------------
//  Cuenta regresiva
// ---------------------------------------------------------------------
function iniciarCuenta() {
  const objetivo = new Date(CONFIG.fechaISO).getTime();
  const nums = {};
  document.querySelectorAll('.countdown__num').forEach((el) => (nums[el.dataset.u] = el));
  const pad = (n) => String(n).padStart(2, '0');

  const tick = () => {
    const diff = objetivo - Date.now();
    if (diff <= 0) {
      $('#cuenta').hidden = true;
      $('#t-faltan').hidden = true;
      const fin = $('#cuenta-fin');
      const despues = diff < -24 * 3600e3;
      fin.textContent = despues ? 'Gracias por acompañarnos' : '¡Hoy es el gran día!';
      fin.hidden = false;
      return false;
    }
    const s = Math.floor(diff / 1000);
    nums.d.textContent = Math.floor(s / 86400);
    nums.h.textContent = pad(Math.floor((s % 86400) / 3600));
    nums.m.textContent = pad(Math.floor((s % 3600) / 60));
    nums.s.textContent = pad(s % 60);
    return true;
  };
  if (tick()) {
    const id = setInterval(() => { if (!tick()) clearInterval(id); }, 1000);
  }
  // Etiqueta accesible estática (no anunciar cada segundo)
  const d = Math.max(0, Math.ceil((objetivo - Date.now()) / 864e5));
  $('#cuenta').setAttribute('aria-label', `Faltan ${d} días para la boda`);
}

// ---------------------------------------------------------------------
//  Calendario (.ics)
// ---------------------------------------------------------------------
function descargarCalendario() {
  const inicio = new Date(CONFIG.fechaISO);
  const fin = new Date(inicio.getTime() + 12 * 3600e3); // hasta las 2:00 AM
  const f = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const txt = (s) => String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Boda Pamela y Luis//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:boda-${f(inicio)}@pamela-luis`,
    `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(inicio)}`,
    `DTEND:${f(fin)}`,
    `SUMMARY:${txt(`Boda de ${CONFIG.novia} y ${CONFIG.novio}`)}`,
    `LOCATION:${txt(`${CONFIG.ceremonia.lugar}, ${CONFIG.ceremonia.zona}`)}`,
    `DESCRIPTION:${txt(`Ceremonia ${CONFIG.ceremonia.hora} en ${CONFIG.ceremonia.lugar} (${CONFIG.ceremonia.mapa}).\nRecepción ${CONFIG.recepcion.hora} en ${CONFIG.recepcion.lugar} (${CONFIG.recepcion.mapa}).`)}`,
    'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Mañana es la boda de Pamela y Luis', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'boda-pamela-luis.ics';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------------------------------------------------------------------
//  Confirmación de asistencia
// ---------------------------------------------------------------------
const root = () => $('#rsvp');
const boletosTxt = (n) => `${n} ${n === 1 ? 'boleto' : 'boletos'}`;

// Fecha límite general; si la familia tiene una propia, se usa esa
let limite = CONFIG.fechaLimiteConfirmacion;
const fechaLimitePasada = () => fechaPasada(limite);
const fechaLimiteTexto = () => fechaTexto(limite);

function pintarFechaLimite() {
  const el = $('#fecha-limite');
  if (!el) return;
  el.hidden = !limite || fechaLimitePasada();
  el.textContent = el.hidden ? '' : `Te pedimos confirmar a más tardar el ${fechaLimiteTexto()}.`;
}

function renderSinEnlace() {
  root().innerHTML = `
    <div class="rsvp__state">
      <p>Para confirmar, abre el enlace personal que te enviamos por WhatsApp. Cada enlace ya trae los boletos de tu familia.</p>
      <p class="quote">¿No lo encuentras? Escríbenos y te lo mandamos de nuevo.</p>
    </div>`;
}

function renderCargando() {
  root().innerHTML = `<div class="skeleton" aria-label="Cargando tu invitación"><span style="width:60%"></span><span style="width:40%"></span><span style="width:80%;height:3.5rem"></span><span style="width:80%;height:3.5rem"></span></div>`;
}

function renderNoEncontrada() {
  root().innerHTML = `
    <div class="rsvp__state">
      <p class="big">No encontramos esta invitación</p>
      <p>Revisa que el enlace esté completo, tal como lo recibiste. Si el problema sigue, escríbenos para enviarte uno nuevo.</p>
    </div>`;
}

function renderError(msg) {
  root().innerHTML = `
    <div class="rsvp__state">
      <p class="big">No pudimos cargar tu invitación</p>
      <p>${esc(msg)}</p>
      <div class="actions"><button class="btn btn--ghost" type="button" id="reintentar">Intentar de nuevo</button></div>
    </div>`;
  $('#reintentar').addEventListener('click', cargarInvitacion);
}

function encabezadoFamilia(inv) {
  return `
    <p class="rsvp__lead">
      <span class="rsvp__family">${esc(inv.nombre)}</span>
      ${inv.boletos ? `<span class="rsvp__tickets">${icon('users')}Esta invitación contiene <strong>${boletosTxt(inv.boletos)}</strong></span>` : ''}
      ${inv.ninos ? `<span class="rsvp__detalle">${detalleNinos(inv.boletos, inv.ninos)}</span>` : ''}
    </p>`;
}

function renderRespuesta(inv, { recienEnviada = false } = {}) {
  const plural = inv.boletos > 1;
  const cerrado = fechaLimitePasada();
  let titulo, texto;
  if (inv.estado === 'asiste') {
    titulo = recienEnviada ? '¡Gracias por confirmar!' : 'Tu asistencia está confirmada';
    texto = inv.boletos > 1
      ? `Reservamos <strong>${boletosTxt(inv.boletos_confirmados)}</strong> de ${inv.boletos}${inv.ninos_confirmados ? `: ${detalleNinos(inv.boletos_confirmados, inv.ninos_confirmados)}` : ''}. Te esperamos el 17 de abril.`
      : 'Reservamos tu lugar. Te esperamos el 17 de abril.';
  } else {
    titulo = recienEnviada ? 'Gracias por avisarnos' : 'Nos avisaste que no podrás venir';
    texto = !inv.boletos ? 'Gracias por acompañarnos desde lejos. Si cambian los planes, escríbenos.' : plural ? 'Los vamos a extrañar. Gracias por acompañarnos desde lejos.' : 'Te vamos a extrañar. Gracias por acompañarnos desde lejos.';
  }
  root().innerHTML = `
    ${encabezadoFamilia(inv)}
    <div class="rsvp__state">
      <div class="seal" aria-hidden="true">${inv.estado === 'asiste' ? ARTE.anillos() : ARTE.corazon()}</div>
      <p class="big" tabindex="-1" id="rsvp-titulo">${titulo}</p>
      <p>${texto}</p>
      ${inv.mensaje ? `<p class="quote">“${esc(inv.mensaje)}”</p>` : ''}
      <div class="actions">
        ${inv.estado === 'asiste' ? `<button class="btn btn--ghost" type="button" id="r-cal">${icon('calendar-plus')}Agregar al calendario</button>` : ''}
        ${cerrado || !inv.boletos ? '' : '<button class="btn btn--quiet" type="button" id="r-cambiar">Cambiar mi respuesta</button>'}
      </div>
      ${cerrado && inv.boletos ? `<p class="quote">La fecha para confirmar terminó el ${fechaLimiteTexto()}. Si necesitas cambiar algo, escríbenos.</p>` : ''}
    </div>`;
  $('#r-cal')?.addEventListener('click', descargarCalendario);
  const sello = $('.seal svg', root());
  if (sello) { sello.setAttribute('data-manual', ''); if (recienEnviada) dibujar(sello, { total: 700 }); }
  $('#r-cambiar')?.addEventListener('click', () => renderFormulario(inv));
  if (recienEnviada) {
    $('#rsvp-titulo').focus({ preventScroll: true });
    if (inv.estado === 'asiste') celebrar($('#confirmar'));
  }
}

function renderFormulario(inv) {
  const plural = inv.boletos > 1;
  const yaRespondio = inv.estado !== 'pendiente';
  const inicialAsiste = inv.estado === 'asiste' ? 'si' : inv.estado === 'no_asiste' ? 'no' : '';
  // Con boletos de niño se pregunta por separado: cada boleto lleva su propio menú
  const asistio = inv.estado === 'asiste';
  const ninos = inv.ninos || 0, adultos = inv.boletos - ninos;
  const cuantos = {
    ninos: asistio ? inv.ninos_confirmados || 0 : ninos,
    adultos: asistio ? inv.boletos_confirmados - (inv.ninos_confirmados || 0) : adultos,
  };
  const grupos = ninos ? [
    { clave: 'adultos', max: adultos, pregunta: '¿Cuántos adultos irán?', uno: 'un adulto', de: `de ${boletosTxt(adultos)} de adulto` },
    { clave: 'ninos', max: ninos, pregunta: '¿Cuántos niños irán?', uno: 'un niño', de: `de ${boletosTxt(ninos)} de niño` },
  ].filter((g) => g.max > 0)
    : [{ clave: 'adultos', max: adultos, pregunta: '¿Cuántos boletos van a ocupar?', uno: 'un boleto', de: `de ${boletosTxt(adultos)}` }];

  root().innerHTML = `
    ${encabezadoFamilia(inv)}
    <form novalidate>
      <fieldset class="field">
        <legend>${plural ? '¿Nos acompañarán?' : '¿Nos acompañarás?'}</legend>
        <div class="choice">
          <input type="radio" name="asiste" id="asiste-si" value="si" ${inicialAsiste === 'si' ? 'checked' : ''}>
          <label for="asiste-si">${plural ? 'Sí, ahí estaremos' : 'Sí, ahí estaré'}</label>
          <input type="radio" name="asiste" id="asiste-no" value="no" ${inicialAsiste === 'no' ? 'checked' : ''}>
          <label for="asiste-no">${plural ? 'No podremos ir' : 'No podré ir'}</label>
        </div>
      </fieldset>

      ${plural ? `
      <div class="counts" id="bloque-cuantos" ${inicialAsiste === 'si' ? '' : 'hidden'}>${grupos.map((g) => `
        <div class="field count" data-grupo="${g.clave}">
          <label id="lbl-${g.clave}" for="cuantos-${g.clave}">${g.pregunta}</label>
          <div class="stepper" role="group" aria-labelledby="lbl-${g.clave}">
            <button type="button" data-paso="-1" aria-label="Quitar ${g.uno}">${icon('minus')}</button>
            <output id="cuantos-${g.clave}" aria-live="polite"></output>
            <button type="button" data-paso="1" aria-label="Agregar ${g.uno}">${icon('plus')}</button>
          </div>
          <p class="count__of">${g.de}</p>
        </div>`).join('')}
      </div>` : ''}

      <div class="field">
        <label for="mensaje">Mensaje para los novios <span class="field__opt">(opcional)</span></label>
        <textarea id="mensaje" name="mensaje" maxlength="500" rows="4" placeholder="Unas palabras para Pamela y Luis">${esc(inv.mensaje || '')}</textarea>
        <p class="field__counter" id="contador" aria-live="off"></p>
      </div>

      <button class="btn btn--primary" type="submit" id="enviar">${yaRespondio ? 'Guardar cambios' : 'Enviar confirmación'}</button>
      <p class="form-error" id="error" role="alert"></p>
    </form>`;

  const form = $('form', root());
  const bloque = $('#bloque-cuantos');
  const err = $('#error');
  const msg = $('#mensaje');
  const contador = $('#contador');

  const total = () => cuantos.adultos + cuantos.ninos;
  const pintar = () => grupos.forEach((g) => {
    const caja = $(`[data-grupo=${g.clave}]`, bloque);
    $('output', caja).textContent = cuantos[g.clave];
    $('[data-paso="-1"]', caja).disabled = cuantos[g.clave] <= 0 || total() <= 1;
    $('[data-paso="1"]', caja).disabled = cuantos[g.clave] >= g.max;
  });
  if (bloque) {
    pintar();
    bloque.addEventListener('click', (e) => {
      const boton = e.target.closest('[data-paso]');
      if (!boton) return;
      cuantos[boton.closest('[data-grupo]').dataset.grupo] += Number(boton.dataset.paso);
      pintar();
    });
  }

  const contar = () => { const n = msg.value.length; contador.textContent = n > 380 ? `${n} de 500` : ''; };
  msg.addEventListener('input', contar); contar();

  form.addEventListener('change', (e) => {
    if (e.target.name !== 'asiste') return;
    err.textContent = '';
    if (bloque) bloque.hidden = e.target.value !== 'si';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const eleccion = form.asiste.value;
    if (!eleccion) {
      err.textContent = plural ? 'Elige si podrán acompañarnos.' : 'Elige si podrás acompañarnos.';
      $('#asiste-si').focus();
      return;
    }
    const btn = $('#enviar');
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner" aria-hidden="true"></span>Enviando';
    err.textContent = '';
    try {
      const actualizada = await submitRsvp(slug, {
        asiste: eleccion === 'si',
        boletos: total(),
        ninos: ninos ? cuantos.ninos : undefined,
        mensaje: msg.value,
      });
      renderRespuesta({ ...inv, ...actualizada }, { recienEnviada: true });
    } catch (ex) {
      btn.disabled = false;
      btn.innerHTML = original;
      err.textContent = ex.message || 'No pudimos guardar tu respuesta. Intenta de nuevo.';
    }
  });
}

async function cargarInvitacion() {
  if (!slug) { renderSinEnlace(); return; }
  renderCargando();
  try {
    const inv = await getInvitation(slug);
    if (!inv) { renderNoEncontrada(); return; }
    if (inv.fecha_limite) limite = inv.fecha_limite;
    pintarFechaLimite();

    familia = inv.nombre;
    $('#destinatario-nombre').textContent = inv.nombre;
    $('#destinatario').hidden = false;

    if (inv.estado === 'pendiente' && !fechaLimitePasada()) renderFormulario(inv);
    else if (inv.estado === 'pendiente') {
      root().innerHTML = `${encabezadoFamilia(inv)}<div class="rsvp__state"><p class="big">La confirmación ya cerró</p><p>La fecha para confirmar fue el ${fechaLimiteTexto()}. Si aún quieres avisarnos algo, escríbenos directamente.</p></div>`;
    } else renderRespuesta(inv);
  } catch (ex) {
    renderError(ex.message);
  }
}

// ---------------------------------------------------------------------
// La confirmación va primero y por separado: si algo decorativo falla,
// la familia siempre puede responder.
cargarInvitacion();
for (const paso of [renderStatic, iniciarCuenta]) {
  try { paso(); } catch (ex) { console.error('[Boda]', ex); }
}
if (isDemo) console.info('[Boda] Modo demo: las confirmaciones se guardan solo en este navegador. Configura Supabase en js/config.js.');
