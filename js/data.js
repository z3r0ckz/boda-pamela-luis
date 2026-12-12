// =====================================================================
//  Capa de datos: Supabase cuando está configurado, modo demo
//  (localStorage del navegador) cuando no.
// =====================================================================
import { CONFIG } from './config.js';

const SUPABASE_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';
const DEMO_KEY = 'boda-pamela-luis-demo-v2';
const DEMO_MESAS_KEY = 'boda-pamela-luis-demo-mesas-v1';

export const isDemo = !(CONFIG.supabase.url && CONFIG.supabase.anonKey);

// ---------------------------------------------------------------------
//  Utilidades
// ---------------------------------------------------------------------
export function slugify(text) {
  return String(text)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function randomSuffix(len = 4) {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

/** ¿Ya terminó ese día ('AAAA-MM-DD') en la Ciudad de México? */
export function fechaPasada(fecha) {
  return !!fecha && Date.now() > new Date(`${fecha}T23:59:59-06:00`).getTime();
}

/** '2027-03-15' -> '15 de marzo' */
export function fechaTexto(fecha) {
  if (!fecha) return '';
  return new Date(`${fecha}T12:00:00-06:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', timeZone: 'America/Mexico_City' });
}

/** '2 de adulto y 1 de niño'; vacío si la familia no tiene boletos de niño. */
export function detalleNinos(total, ninos) {
  if (!ninos) return '';
  return total > ninos ? `${total - ninos} de adulto y ${ninos} de niño` : `${ninos} de niño`;
}

export function newSlug(nombre) {
  const base = slugify(nombre) || 'invitado';
  return `${base}-${randomSuffix()}`;
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) { existing.addEventListener('load', resolve); if (window.supabase) resolve(); return; }
    const s = document.createElement('script');
    s.src = src; s.async = true;
    s.onload = resolve;
    s.onerror = () => reject(new Error('No se pudo cargar la librería de Supabase. Revisa tu conexión.'));
    document.head.appendChild(s);
  });
}

let clientPromise = null;
function client() {
  if (isDemo) return null;
  if (!clientPromise) {
    clientPromise = loadScript(SUPABASE_CDN).then(() =>
      window.supabase.createClient(CONFIG.supabase.url, CONFIG.supabase.anonKey, {
        auth: { persistSession: true, storageKey: 'boda-pamela-luis-auth' },
      })
    );
  }
  return clientPromise;
}

// ---------------------------------------------------------------------
//  Modo demo
// ---------------------------------------------------------------------
const nowIso = () => new Date().toISOString();
const daysAgo = (d) => new Date(Date.now() - d * 864e5).toISOString();

function demoSeed() {
  const rows = [
    { slug: 'familia-hernandez-ruiz-k7m2', nombre: 'Familia Hernández Ruiz', boletos: 4, ninos: 1, telefono: '5545127830', estado: 'asiste', boletos_confirmados: 4, ninos_confirmados: 1, mensaje: '¡No nos lo perderíamos por nada! Los queremos mucho.', respondido_at: daysAgo(3) },
    { slug: 'familia-martinez-olvera-p3xd', nombre: 'Familia Martínez Olvera', boletos: 2, telefono: '5591834406', estado: 'pendiente', boletos_confirmados: 0, mensaje: null, respondido_at: null },
    { slug: 'tia-rosa-galicia-w9tq', nombre: 'Tía Rosa Galicia', boletos: 1, telefono: '', estado: 'asiste', boletos_confirmados: 1, mensaje: 'Ahí estaré, mijo. Que Dios los bendiga.', respondido_at: daysAgo(1) },
    { slug: 'familia-sanchez-pena-h4rv', nombre: 'Familia Sánchez Peña', boletos: 5, ninos: 2, telefono: '5527760319', estado: 'asiste', boletos_confirmados: 3, mensaje: 'Vamos 3, los niños se quedan con la abuela.', respondido_at: daysAgo(6) },
    { slug: 'diego-y-fernanda-b2nc', nombre: 'Diego y Fernanda', boletos: 2, telefono: '5563019942', estado: 'no_asiste', boletos_confirmados: 0, mensaje: 'Estaremos fuera del país, pero los acompañamos de corazón.', respondido_at: daysAgo(2) },
    { slug: 'familia-ortega-luna-s6fj', nombre: 'Familia Ortega Luna', boletos: 3, ninos: 1, telefono: '5538421175', estado: 'pendiente', boletos_confirmados: 0, mensaje: null, respondido_at: null },
  ];
  return rows.map((r, i) => ({ id: `demo-${i + 1}`, notas: '', ninos: 0, ninos_confirmados: 0, created_at: daysAgo(10 - i), updated_at: r.respondido_at || daysAgo(10 - i), ...r }));
}

function demoRead() {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* almacenamiento no disponible */ }
  const seed = demoSeed();
  demoWrite(seed);
  return seed;
}

function demoWrite(rows) {
  try { localStorage.setItem(DEMO_KEY, JSON.stringify(rows)); } catch { /* sin almacenamiento */ }
  try { demoChannel?.postMessage('changed'); } catch { /* sin canal */ }
}

// Mesas del modo demo: 27 de 10 personas, con algunas familias ya sentadas
function demoMesasRead() {
  try {
    const raw = localStorage.getItem(DEMO_MESAS_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* almacenamiento no disponible */ }
  const datos = {
    mesas: Array.from({ length: 27 }, (_, i) => ({ id: `mesa-${i + 1}`, numero: i + 1, nombre: i === 0 ? 'Familia de la novia' : null, capacidad: 10 })),
    asientos: [
      { mesa_id: 'mesa-1', invitacion_id: 'demo-1', lugares: 4, ninos: 1 },
      { mesa_id: 'mesa-1', invitacion_id: 'demo-3', lugares: 1, ninos: 0 },
    ],
  };
  demoMesasWrite(datos);
  return datos;
}

function demoMesasWrite(datos) {
  try { localStorage.setItem(DEMO_MESAS_KEY, JSON.stringify(datos)); } catch { /* sin almacenamiento */ }
  try { demoChannel?.postMessage('changed'); } catch { /* sin canal */ }
}

const demoChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('boda-demo') : null;

export function resetDemo() {
  try { localStorage.removeItem(DEMO_KEY); localStorage.removeItem(DEMO_MESAS_KEY); } catch { /* nada */ }
  demoRead();
  try { demoChannel?.postMessage('changed'); } catch { /* nada */ }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------
//  API pública para invitados
// ---------------------------------------------------------------------
export async function getInvitation(slug) {
  slug = String(slug || '').toLowerCase().trim();
  if (!slug) return null;
  if (isDemo) {
    await wait(350);
    const row = demoRead().find((r) => r.slug === slug);
    return row ? pickPublic(row) : null;
  }
  const sb = await client();
  const { data, error } = await sb.rpc('obtener_invitacion', { p_slug: slug });
  if (error) throw new Error('No pudimos cargar tu invitación. Intenta de nuevo en unos minutos.');
  return data && data.length ? data[0] : null;
}

/** "boletos" es el total que asistirá; "ninos", cuántos de ellos son niños (solo si la familia tiene boletos de niño). */
export async function submitRsvp(slug, { asiste, boletos, ninos, mensaje }) {
  slug = String(slug || '').toLowerCase().trim();
  mensaje = (mensaje || '').trim().slice(0, 1000) || null;
  if (isDemo) {
    await wait(600);
    const rows = demoRead();
    const row = rows.find((r) => r.slug === slug);
    if (!row) throw new Error('Esta invitación ya no existe. Pide a los novios un enlace nuevo.');
    if (asiste && !row.boletos) throw new Error('El número de boletos no es válido para esta invitación.');
    const k = asiste ? Math.max(0, Math.min(row.ninos || 0, ninos | 0)) : 0;
    const n = asiste ? Math.max(1, k + Math.min(row.boletos - (row.ninos || 0), (boletos | 0) - k)) : 0;
    Object.assign(row, { estado: asiste ? 'asiste' : 'no_asiste', boletos_confirmados: n, ninos_confirmados: k, mensaje, respondido_at: nowIso(), updated_at: nowIso() });
    demoWrite(rows);
    return pickPublic(row);
  }
  const sb = await client();
  const { data, error } = await sb.rpc('responder_invitacion', {
    p_slug: slug, p_asiste: !!asiste, p_boletos: asiste ? boletos | 0 : 0, p_mensaje: mensaje,
    ...(ninos === undefined ? {} : { p_ninos: asiste ? ninos | 0 : 0 }),
  });
  if (error) throw new Error(error.message?.includes('boletos') ? 'El número de boletos no es válido para esta invitación.' : 'No pudimos guardar tu respuesta. Revisa tu conexión e intenta de nuevo.');
  return data && data.length ? data[0] : null;
}

function pickPublic(r) {
  return { nombre: r.nombre, boletos: r.boletos, estado: r.estado, boletos_confirmados: r.boletos_confirmados, mensaje: r.mensaje, respondido_at: r.respondido_at, fecha_limite: r.fecha_limite || null, ninos: r.ninos || 0, ninos_confirmados: r.ninos_confirmados || 0 };
}

// ---------------------------------------------------------------------
//  API del panel de administración
// ---------------------------------------------------------------------
export const admin = {
  async getSession() {
    if (isDemo) return { user: { email: 'demo@boda.local' } };
    const sb = await client();
    const { data } = await sb.auth.getSession();
    return data.session;
  },

  async signIn(email, password) {
    if (isDemo) return { user: { email } };
    const sb = await client();
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw new Error('Correo o contraseña incorrectos.');
    return data.session;
  },

  async signOut() {
    if (isDemo) return;
    const sb = await client();
    await sb.auth.signOut();
  },

  async list() {
    if (isDemo) { await wait(250); return demoRead().slice().sort(byCreated); }
    const sb = await client();
    const { data, error } = await sb.from('invitaciones').select('*').order('created_at', { ascending: true });
    if (error) throw new Error(error.code === '42501' || error.message?.includes('permission')
      ? 'Tu cuenta no tiene permiso de administrador. Agrega tu correo a la tabla "admins" en Supabase.'
      : 'No se pudo cargar la lista de invitaciones.');
    return data;
  },

  async create(values) {
    const row = cleanRow(values);
    row.slug = values.slug || newSlug(row.nombre);
    if (isDemo) {
      const rows = demoRead();
      const full = { id: `demo-${Date.now()}`, created_at: nowIso(), updated_at: nowIso(), estado: 'pendiente', boletos_confirmados: 0, mensaje: null, respondido_at: null, ...row };
      rows.push(full); demoWrite(rows); return full;
    }
    const sb = await client();
    const { data, error } = await sb.from('invitaciones').insert(row).select().single();
    if (error) throw new Error(FALTA_SQL(error) || (error.code === '23505' ? 'Ya existe una invitación con ese enlace.' : 'No se pudo guardar la invitación.'));
    return data;
  },

  async createMany(list) {
    // Todas las filas deben llevar las mismas columnas
    const conNinos = list.some((v) => v.ninos > 0);
    const rows = list.map((v) => ({ ...cleanRow(conNinos ? { ...v, ninos: v.ninos || 0 } : v), slug: newSlug(v.nombre) }));
    if (isDemo) {
      const all = demoRead();
      rows.forEach((r, i) => all.push({ id: `demo-${Date.now()}-${i}`, created_at: nowIso(), updated_at: nowIso(), estado: 'pendiente', boletos_confirmados: 0, mensaje: null, respondido_at: null, ...r }));
      demoWrite(all); return rows.length;
    }
    const sb = await client();
    const { error } = await sb.from('invitaciones').insert(rows);
    if (error) throw new Error(FALTA_SQL(error) || 'No se pudo importar la lista. Revisa que cada fila tenga nombre y boletos.');
    return rows.length;
  },

  async update(id, values) {
    const patch = cleanRow(values);
    if ('estado' in values) {
      patch.estado = values.estado;
      patch.boletos_confirmados = values.estado === 'asiste' ? Math.max(1, Math.min(patch.boletos, values.boletos_confirmados | 0)) : 0;
      if (values.estado === 'pendiente') patch.respondido_at = null;
      else if (values.marcarRespondido) patch.respondido_at = nowIso();
    }
    if ('ninos_confirmados' in values) patch.ninos_confirmados = Math.max(0, values.ninos_confirmados | 0);
    if (isDemo) {
      const rows = demoRead();
      const row = rows.find((r) => r.id === id);
      Object.assign(row, patch, { updated_at: nowIso() });
      demoWrite(rows); return row;
    }
    const sb = await client();
    const { data, error } = await sb.from('invitaciones').update(patch).eq('id', id).select().single();
    if (error) throw new Error(FALTA_SQL(error) || (error.code === '23514' && patch.boletos === 0
      ? 'No se pudieron liberar. Si la familia sigue como “No asistirán”, ejecuta la sección "LIBERAR BOLETOS" de supabase/schema.sql.'
      : 'No se pudieron guardar los cambios.'));
    return data;
  },

  async remove(id) {
    if (isDemo) {
      demoWrite(demoRead().filter((r) => r.id !== id));
      const d = demoMesasRead();
      d.asientos = d.asientos.filter((a) => a.invitacion_id !== id);
      demoMesasWrite(d);
      return;
    }
    const sb = await client();
    const { error } = await sb.from('invitaciones').delete().eq('id', id);
    if (error) throw new Error('No se pudo eliminar la invitación.');
  },

  // --- Mesas (solo control interno) ---
  async listMesas() {
    if (isDemo) { const d = demoMesasRead(); return { mesas: d.mesas.slice().sort(byNumero), asientos: d.asientos }; }
    const sb = await client();
    const [m, a] = await Promise.all([
      sb.from('mesas').select('id, numero, nombre, capacidad').order('numero'),
      sb.from('asientos').select('*'),
    ]);
    const error = m.error || a.error;
    if (error) {
      const faltaSql = ['PGRST205', '42P01'].includes(error.code);
      throw Object.assign(new Error(faltaSql
        ? 'Falta crear las mesas en Supabase. Ejecuta la sección "MESAS" de supabase/schema.sql en el SQL Editor y recarga esta página.'
        : 'No se pudieron cargar las mesas. Revisa tu conexión e intenta de nuevo.'), { faltaSql });
    }
    return { mesas: m.data, asientos: a.data };
  },

  async createMesas(lista) {
    const rows = lista.map((m) => cleanMesa(m));
    if (isDemo) {
      const d = demoMesasRead();
      rows.forEach((r) => d.mesas.push({ id: `mesa-${Date.now()}-${r.numero}`, nombre: null, ...r }));
      demoMesasWrite(d); return;
    }
    const sb = await client();
    const { error } = await sb.from('mesas').insert(rows);
    if (error) throw new Error(error.code === '23505' ? 'Alguien más acaba de agregar mesas. Intenta de nuevo.' : 'No se pudieron agregar las mesas.');
  },

  async updateMesa(id, values) {
    const patch = cleanMesa(values);
    if (isDemo) {
      const d = demoMesasRead();
      if ('capacidad' in patch && patch.capacidad < ocupadosDemo(d, id)) throw new Error(SIN_CUPO);
      Object.assign(d.mesas.find((m) => m.id === id), patch);
      demoMesasWrite(d); return;
    }
    const sb = await client();
    const { error } = await sb.from('mesas').update(patch).eq('id', id);
    if (error) throw new Error(error.code === '23514' ? SIN_CUPO : 'No se pudo guardar la mesa.');
  },

  async removeMesa(id) {
    if (isDemo) {
      const d = demoMesasRead();
      demoMesasWrite({ mesas: d.mesas.filter((m) => m.id !== id), asientos: d.asientos.filter((a) => a.mesa_id !== id) });
      return;
    }
    const sb = await client();
    const { error } = await sb.from('mesas').delete().eq('id', id);
    if (error) throw new Error('No se pudo quitar la mesa.');
  },

  // Deja a la familia con "lugares" en esa mesa ("ninos" de ellos son de niño); con 0 la quita.
  async setAsiento(mesa_id, invitacion_id, lugares, ninos) {
    const fila = { mesa_id, invitacion_id, lugares, ...(ninos === undefined ? {} : { ninos }) };
    const esta = (a) => a.mesa_id === mesa_id && a.invitacion_id === invitacion_id;
    if (isDemo) {
      const d = demoMesasRead();
      const otros = d.asientos.filter((a) => !esta(a));
      const mesa = d.mesas.find((m) => m.id === mesa_id);
      if (lugares > 0 && ocupadosDemo({ asientos: otros }, mesa_id) + lugares > mesa.capacidad) throw new Error(SIN_CUPO);
      d.asientos = lugares > 0 ? [...otros, fila] : otros;
      demoMesasWrite(d); return;
    }
    const sb = await client();
    const { error } = lugares > 0
      ? await sb.from('asientos').upsert(fila)
      : await sb.from('asientos').delete().eq('mesa_id', mesa_id).eq('invitacion_id', invitacion_id);
    if (error) throw new Error(error.code === '23514' ? SIN_CUPO : 'No se pudo guardar el lugar. Intenta de nuevo.');
  },

  // Llama a onChange(evento) cada vez que cambie algo (tiempo real).
  async subscribe(onChange) {
    if (isDemo) {
      const handler = () => onChange({ type: 'demo' });
      demoChannel?.addEventListener('message', handler);
      window.addEventListener('storage', (e) => { if (e.key === DEMO_KEY || e.key === DEMO_MESAS_KEY) handler(); });
      return () => demoChannel?.removeEventListener('message', handler);
    }
    const sb = await client();
    const channel = sb.channel('invitaciones-cambios')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'invitaciones' }, (payload) =>
        onChange({ type: payload.eventType, nuevo: payload.new, anterior: payload.old }))
      .subscribe();
    // Canal aparte: si las mesas aún no existen en Supabase, las confirmaciones siguen llegando
    const canalMesas = sb.channel('mesas-cambios');
    ['mesas', 'asientos'].forEach((table) =>
      canalMesas.on('postgres_changes', { event: '*', schema: 'public', table }, () => onChange({ type: 'mesas' })));
    canalMesas.subscribe();
    return () => { sb.removeChannel(channel); sb.removeChannel(canalMesas); };
  },
};

// Faltan columnas en Supabase (fecha_limite o ninos)
const FALTA_SQL = (error) => (error.code === 'PGRST204' || error.code === '42703')
  && 'Falta un paso en Supabase: ejecuta la sección "FECHA LÍMITE, BOLETOS DE NIÑO" de supabase/schema.sql.';

function cleanRow(v) {
  const row = {};
  if ('nombre' in v) row.nombre = String(v.nombre || '').trim().slice(0, 120);
  if ('boletos' in v) row.boletos = Number(v.boletos) === 0 ? 0 : Math.max(1, Math.min(30, parseInt(v.boletos, 10) || 1)); // 0: boletos liberados
  if ('ninos' in v) row.ninos = Math.max(0, Math.min(row.boletos ?? 30, parseInt(v.ninos, 10) || 0));
  if ('telefono' in v) row.telefono = String(v.telefono || '').replace(/[^\d+]/g, '').slice(0, 16);
  if ('notas' in v) row.notas = String(v.notas || '').trim().slice(0, 500);
  if ('fecha_limite' in v) row.fecha_limite = /^\d{4}-\d\d-\d\d$/.test(v.fecha_limite) ? v.fecha_limite : null;
  return row;
}

const SIN_CUPO = 'Esa mesa no tiene suficientes lugares.';
const byNumero = (a, b) => a.numero - b.numero;
const ocupadosDemo = (d, id) => d.asientos.reduce((n, a) => n + (a.mesa_id === id ? a.lugares : 0), 0);

function cleanMesa(v) {
  const row = {};
  if ('numero' in v) row.numero = v.numero | 0;
  if ('nombre' in v) row.nombre = String(v.nombre || '').trim().slice(0, 60) || null;
  if ('capacidad' in v) row.capacidad = Math.max(1, Math.min(50, parseInt(v.capacidad, 10) || 1));
  return row;
}

const byCreated = (a, b) => String(a.created_at).localeCompare(String(b.created_at));

export function invitationUrl(slug) {
  let base = CONFIG.urlSitio;
  if (!base) {
    const u = new URL(location.href);
    u.search = ''; u.hash = '';
    u.pathname = u.pathname.replace(/[^/]*$/, '');
    base = u.toString();
  }
  if (!base.endsWith('/')) base += '/';
  return `${base}?id=${encodeURIComponent(slug)}`;
}
