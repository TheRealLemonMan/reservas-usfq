// Prueba de integración en seco: las rutas reales de index.js con un Supabase en memoria y un transporte SMTP
// falso que captura los mensajes. No hay red, ni base de datos real, ni correos reales.
const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const nodemailer = require('nodemailer');

// --- Entorno: SMTP "configurado" con valores falsos; el transporte se reemplaza abajo -----------------------
Object.assign(process.env, {
  SUPABASE_URL: 'http://supabase.invalid',
  SUPABASE_SERVICE_ROLE_KEY: 'clave-falsa',
  CLIENT_URL: 'https://reservas-usfq.onrender.com',
  APP_URL: 'https://reservas-usfq.onrender.com/',
  SMTP_HOST: 'smtp.invalid',
  SMTP_PORT: '587',
  SMTP_USER: 'usuario',
  SMTP_PASS: 'clave',
  EMAIL_FROM: 'Reservas USFQ <reservas@ejemplo.com>',
});

const enviados = [];
nodemailer.createTransport = () => ({
  sendMail: async (m) => {
    enviados.push(m);
    return { messageId: `prueba-${enviados.length}` };
  },
});

// --- Supabase en memoria ---------------------------------------------------------------------------------
const db = {
  profiles: [
    { id: 'u-est', email: 'ana@estud.usfq.edu.ec', full_name: 'Ana Ejemplo', role: 'usuario', admin_notes: [], is_active: true },
    { id: 'u-adm', email: 'admin@usfq.edu.ec', full_name: 'Admin Ejemplo', role: 'admin', admin_notes: [], is_active: true },
  ],
  reservations: [],
  reservation_items: [],
  notifications: [],
  ratings: [],
  security_contacts: [{ id: 1, name: 'Guardia', email: 'seguridad@usfq.edu.ec', is_active: true }],
  assets: [
    { id: 7, product_id: 70, name: 'Cámara de ejemplo', serial_number: 'DEMO-007', status: 'disponible', maintenance_note: null },
    { id: 8, product_id: 80, name: 'Lente de ejemplo', serial_number: 'DEMO-008', status: 'mantenimiento', maintenance_note: 'Limpieza' },
  ],
  products: [], stock_items: [], kits: [], spaces: [],
};
const usuariosAuth = {
  'u-est': { id: 'u-est', email: 'ana@estud.usfq.edu.ec', user_metadata: {} },
  'u-adm': { id: 'u-adm', email: 'admin@usfq.edu.ec', user_metadata: {} },
};
const tokens = { 'token-est': 'u-est', 'token-adm': 'u-adm' };
let siguienteId = 100;

function consulta(tabla) {
  const filtros = [];
  let operacion = 'select';
  let carga = null;
  let embebidos = '';
  let limite = null;
  const q = {
    select(campos = '*') { embebidos = String(campos); return q; },
    insert(filas) { operacion = 'insert'; carga = Array.isArray(filas) ? filas : [filas]; return q; },
    update(cambios) { operacion = 'update'; carga = cambios; return q; },
    delete() { operacion = 'delete'; return q; },
    eq(c, v) { filtros.push((f) => f[c] === v); return q; },
    neq(c, v) { filtros.push((f) => f[c] !== v); return q; },
    is(c, v) { filtros.push((f) => (f[c] ?? null) === v); return q; },
    in(c, vs) { filtros.push((f) => vs.includes(f[c])); return q; },
    lt(c, v) { filtros.push((f) => f[c] < v); return q; },
    lte(c, v) { filtros.push((f) => f[c] <= v); return q; },
    gt(c, v) { filtros.push((f) => f[c] > v); return q; },
    order() { return q; },
    limit(n) { limite = n; return q; },
    maybeSingle() { return ejecutar().then(({ data, error }) => ({ data: data?.[0] ?? null, error })); },
    single() { return ejecutar().then(({ data, error }) => ({ data: data?.[0] ?? null, error: error || (data?.length ? null : { message: 'sin filas' }) })); },
    then(ok, mal) { return ejecutar().then(ok, mal); },
  };
  const conEmbebidos = (fila) =>
    tabla === 'reservations' && /reservation_items\s*\(/.test(embebidos)
      ? { ...fila, reservation_items: db.reservation_items.filter((i) => i.reservation_id === fila.id).map((i) => ({ ...i })) }
      : { ...fila };
  async function ejecutar() {
    const filas = db[tabla];
    if (operacion === 'insert') {
      const nuevas = carga.map((f) => ({ id: f.id ?? siguienteId++, ...f }));
      filas.push(...nuevas);
      return { data: nuevas.map(conEmbebidos), error: null };
    }
    const coinciden = filas.filter((f) => filtros.every((fn) => fn(f)));
    if (operacion === 'update') {
      coinciden.forEach((f) => Object.assign(f, carga));
      return { data: coinciden.map(conEmbebidos), error: null };
    }
    if (operacion === 'delete') {
      db[tabla] = filas.filter((f) => !coinciden.includes(f));
      return { data: coinciden, error: null };
    }
    const datos = coinciden.map(conEmbebidos);
    return { data: limite ? datos.slice(0, limite) : datos, error: null };
  }
  return q;
}

const supabaseFalso = {
  from: consulta,
  auth: {
    getUser: async (token) => (tokens[token] ? { data: { user: usuariosAuth[tokens[token]] }, error: null } : { data: null, error: { message: 'x' } }),
    admin: {
      getUserById: async (id) => ({ data: { user: usuariosAuth[id] }, error: null }),
      updateUserById: async (id, { user_metadata }) => {
        usuariosAuth[id].user_metadata = user_metadata;
        return { data: { user: usuariosAuth[id] }, error: null };
      },
      createUser: async ({ email, user_metadata }) => {
        const id = `u-${siguienteId++}`;
        usuariosAuth[id] = { id, email, user_metadata };
        return { data: { user: usuariosAuth[id] }, error: null };
      },
      deleteUser: async () => ({ error: null }),
    },
  },
};

const cargarOriginal = Module._load;
Module._load = function (pedido, ...resto) {
  if (pedido === '@supabase/supabase-js') return { createClient: () => supabaseFalso };
  return cargarOriginal.call(this, pedido, ...resto);
};
const { app, enviarRecordatorioMantenimiento } = require('../index.js');
Module._load = cargarOriginal;

// --- Utilidades ----------------------------------------------------------------------------------------
let servidor;
let base;
test.before(async () => {
  servidor = app.listen(0);
  await new Promise((r) => servidor.once('listening', r));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
test.after(() => servidor.close());

async function llamar(metodo, ruta, token, cuerpo) {
  const r = await fetch(base + ruta, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  return { status: r.status, json: await r.json() };
}

// El correo sale con setImmediate y varias consultas asíncronas: se espera hasta que llegue.
async function esperarCorreos(cantidad) {
  for (let i = 0; i < 200 && enviados.length < cantidad; i++) await new Promise((r) => setTimeout(r, 5));
  assert.equal(enviados.length, cantidad, `se esperaban ${cantidad} correos y llegaron ${enviados.length}`);
}

function crearReserva(estado) {
  const id = `res-${siguienteId++}`;
  // Lunes 14 de diciembre de 2026, 09:00–16:00 en Quito (UTC−5): dentro del horario.
  db.reservations.push({
    id, code: `R-${String(siguienteId).padStart(5, '0')}`, user_id: 'u-est',
    pickup_at: '2026-12-14T14:00:00.000Z', return_at: '2026-12-14T21:00:00.000Z',
    duration_type: 'menos_de_un_mes', reason_note: 'Cortometraje', status: estado,
  });
  db.reservation_items.push({ id: siguienteId++, reservation_id: id, item_type: 'asset', asset_id: 7, product_id: 70, quantity: 1 });
  return db.reservations.at(-1);
}

// --- Pruebas -------------------------------------------------------------------------------------------
test('solicitud enviada: responde sin esperar el correo, lo envía en el idioma pedido y marca email_sent', async () => {
  enviados.length = 0;
  const reserva = crearReserva('en_revision');
  const r = await llamar('POST', `/api/reservations/${reserva.id}/submitted`, 'token-est', { idioma: 'en' });
  assert.equal(r.status, 200);
  await esperarCorreos(1);
  assert.equal(enviados[0].to, 'ana@estud.usfq.edu.ec');
  assert.equal(enviados[0].subject, `We received your request ${reserva.code}`);
  assert.match(enviados[0].html, /Cámara de ejemplo \(DEMO-007\)/);
  assert.equal(usuariosAuth['u-est'].user_metadata.idioma, 'en');
  await new Promise((res) => setTimeout(res, 20));
  assert.equal(db.notifications.find((n) => n.id === r.json.notification.id).email_sent, true);
});

test('aprobada: correo al estudiante (en su idioma guardado) y comprobante a Seguridad', async () => {
  enviados.length = 0;
  const reserva = crearReserva('en_revision');
  const r = await llamar('PATCH', `/api/admin/reservations/${reserva.id}/decision`, 'token-adm', { decision: 'aprobada' });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  await esperarCorreos(2);
  const alEstudiante = enviados.find((m) => m.to === 'ana@estud.usfq.edu.ec');
  const aSeguridad = enviados.find((m) => m.to === 'seguridad@usfq.edu.ec');
  assert.equal(alEstudiante.subject, `Reservation ${reserva.code} approved`);
  assert.match(aSeguridad.subject, new RegExp(`Comprobante de reserva ${reserva.code}`));
  assert.match(aSeguridad.html, /Ana Ejemplo/);
});

test('rechazada: el correo incluye el motivo', async () => {
  enviados.length = 0;
  usuariosAuth['u-est'].user_metadata.idioma = 'es';
  const reserva = crearReserva('en_revision');
  const r = await llamar('PATCH', `/api/admin/reservations/${reserva.id}/decision`, 'token-adm', { decision: 'rechazada', note: 'Equipo en mantenimiento' });
  assert.equal(r.status, 200);
  await esperarCorreos(1);
  assert.equal(enviados[0].subject, `Reserva ${reserva.code} rechazada`);
  assert.match(enviados[0].html, /Equipo en mantenimiento/);
});

test('devuelta y calificada con menos de 5: dos correos, el segundo con motivo e ítems afectados', async () => {
  enviados.length = 0;
  const reserva = crearReserva('retirada');
  const d = await llamar('PATCH', `/api/admin/reservations/${reserva.id}/status`, 'token-adm', { status: 'devuelta' });
  assert.equal(d.status, 200);
  await esperarCorreos(1);
  assert.equal(enviados[0].subject, `Devolución registrada: ${reserva.code}`);

  const item = db.reservation_items.find((i) => i.reservation_id === reserva.id);
  const c = await llamar('POST', '/api/ratings', 'token-adm', {
    reservation_id: reserva.id, target_type: 'user', score: 3, motivo: 'dano_fisico', comment: 'Rayón en el lente', items_afectados: [item.id],
  });
  assert.equal(c.status, 201, JSON.stringify(c.json));
  await esperarCorreos(2);
  assert.equal(enviados[1].subject, `Calificación de tu devolución ${reserva.code}`);
  assert.match(enviados[1].html, /Daño físico \/ mal uso/);
  assert.match(enviados[1].html, /Rayón en el lente/);
  assert.match(enviados[1].html, /Cámara de ejemplo/);
});

test('cuenta nueva: bienvenida sin la contraseña', async () => {
  enviados.length = 0;
  const r = await llamar('POST', '/api/admin/users', 'token-adm', {
    email: 'nuevo@estud.usfq.edu.ec', password: 'ClaveSecreta123', full_name: 'Nuevo Ejemplo', role: 'usuario',
  });
  assert.equal(r.status, 201, JSON.stringify(r.json));
  await esperarCorreos(1);
  assert.equal(enviados[0].to, 'nuevo@estud.usfq.edu.ec');
  assert.equal(enviados[0].subject, 'Tu cuenta de Reservas USFQ está lista');
  assert.doesNotMatch(enviados[0].html + enviados[0].text, /ClaveSecreta123/);
});

test('recordatorio mensual: lista los equipos en mantenimiento a cada admin', async () => {
  enviados.length = 0;
  await enviarRecordatorioMantenimiento();
  assert.equal(enviados.length, 1);
  assert.equal(enviados[0].to, 'admin@usfq.edu.ec');
  assert.match(enviados[0].text, /Lente de ejemplo \(DEMO-008\) — Limpieza/);
});
