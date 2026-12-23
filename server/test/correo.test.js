// Pruebas del módulo de correo en seco: jsonTransport de nodemailer arma el mensaje sin abrir ninguna conexión.
// Ejecutar: cd server && npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const nodemailer = require('nodemailer');

const VARIABLES = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM'];
for (const v of VARIABLES) delete process.env[v];

const correo = require('../services/email');
const p = require('../services/plantillasCorreo');

const transportePrueba = () => nodemailer.createTransport({ jsonTransport: true });
const RESERVA = {
  codigo: 'R-00042',
  retiro: '2026-12-14T14:00:00.000Z',
  devolucion: '2026-12-16T21:00:00.000Z',
  duracion: 'menos_de_un_mes',
  motivoReserva: 'Cortometraje de clase',
  items: ['Cámara de ejemplo (DEMO-001)', 'Trípode de ejemplo × 2'],
};

test('sin SMTP_* el correo se omite sin lanzar y avisa una sola vez', async () => {
  assert.equal(correo.correoConfigurado(), false);
  assert.deepEqual(correo.variablesFaltantes(), VARIABLES);

  const avisos = [];
  const original = console.warn;
  console.warn = (m) => avisos.push(m);
  try {
    const a = await correo.enviarCorreo({ para: 'alguien@usfq.edu.ec', asunto: 'x', html: '<p>x</p>', texto: 'x' });
    const b = await correo.enviarCorreo({ para: 'alguien@usfq.edu.ec', asunto: 'y', html: '<p>y</p>', texto: 'y' });
    assert.equal(a.enviado, false);
    assert.equal(a.omitido, true);
    assert.equal(a.motivo, 'smtp_no_configurado');
    assert.equal(b.omitido, true);
  } finally {
    console.warn = original;
  }
  assert.equal(avisos.length, 1);
  assert.match(avisos[0], /SMTP_HOST/);
});

test('correoConfigurado exige las 5 variables', () => {
  const completo = { SMTP_HOST: 'h', SMTP_PORT: '587', SMTP_USER: 'u', SMTP_PASS: 'p', EMAIL_FROM: 'a@b.c' };
  assert.equal(correo.correoConfigurado(completo), true);
  assert.equal(correo.correoConfigurado({ ...completo, SMTP_PASS: '  ' }), false);
});

test('el transporte usa TLS directo en 465/2465 y STARTTLS obligatorio en 587/2525', () => {
  const base = { SMTP_HOST: 'smtp.ejemplo.com', SMTP_USER: 'u', SMTP_PASS: 'p' };
  const t465 = correo.crearTransporte({ ...base, SMTP_PORT: '465' });
  const t587 = correo.crearTransporte({ ...base, SMTP_PORT: '587' });
  assert.equal(t465.options.secure, true);
  assert.equal(t587.options.secure, false);
  assert.equal(t587.options.requireTLS, true);
  assert.equal(correo.crearTransporte({ ...base, SMTP_PORT: '2465' }).options.secure, true);
  const t2525 = correo.crearTransporte({ ...base, SMTP_PORT: '2525' });
  assert.equal(t2525.options.secure, false);
  assert.equal(t2525.options.requireTLS, true);
});

test('con transporte arma el mensaje completo (html + texto) sin red', async () => {
  const m = p.plantillaSolicitudRecibida({ idioma: 'es', nombre: 'Ana', ...RESERVA });
  const r = await correo.enviarCorreo(
    { para: 'ana@estud.usfq.edu.ec', asunto: m.asunto, html: m.html, texto: m.texto },
    { transporte: transportePrueba(), remitente: 'Reservas USFQ <reservas@ejemplo.com>' }
  );
  assert.equal(r.enviado, true);
  const enviado = JSON.parse(r.info.message);
  assert.equal(enviado.subject, 'Recibimos tu solicitud R-00042');
  assert.equal(enviado.to[0].address, 'ana@estud.usfq.edu.ec');
  assert.match(enviado.html, /R-00042/);
  assert.match(enviado.text, /Trípode de ejemplo × 2/);
});

test('si el proveedor falla, devuelve el error sin lanzar', async () => {
  const roto = { sendMail: async () => { throw Object.assign(new Error('Auth failed'), { code: 'EAUTH' }); } };
  const original = console.error;
  console.error = () => {};
  try {
    const r = await correo.enviarCorreo({ para: 'a@usfq.edu.ec', asunto: 'x', html: 'x', texto: 'x' }, { transporte: roto });
    assert.equal(r.enviado, false);
    assert.equal(r.error.code, 'EAUTH');
  } finally {
    console.error = original;
  }
});

test('sin destinatario no intenta enviar', async () => {
  const r = await correo.enviarCorreo({ para: ['', null], asunto: 'x', html: 'x', texto: 'x' }, { transporte: transportePrueba() });
  assert.equal(r.motivo, 'sin_destinatario');
});

test('enviarEnSegundoPlano vuelve de inmediato y no lanza', () => {
  assert.doesNotThrow(() => correo.enviarEnSegundoPlano({ para: 'a@usfq.edu.ec', asunto: 'x', html: 'x', texto: 'x' }));
});

test('las plantillas escapan HTML de datos del usuario', () => {
  const m = p.plantillaCambioEstado({
    idioma: 'es',
    estado: 'rechazada',
    nombre: '<script>alert(1)</script>',
    motivoRechazo: '"><img src=x onerror=alert(1)>',
    ...RESERVA,
  });
  assert.doesNotMatch(m.html, /<script>alert/);
  assert.doesNotMatch(m.html, /<img src=x/);
  assert.match(m.html, /&lt;script&gt;/);
});

test('solicitud recibida: código, horario, equipos y campanita en ES y EN', () => {
  const es = p.plantillaSolicitudRecibida({ idioma: 'es', nombre: 'Ana', ...RESERVA });
  const en = p.plantillaSolicitudRecibida({ idioma: 'en', nombre: 'Ana', ...RESERVA });
  assert.match(es.html, /campanita/);
  assert.match(es.html, /Menos de un mes/);
  assert.match(es.html, /Cámara de ejemplo/);
  assert.match(es.html, /lang="es"/);
  assert.equal(en.asunto, 'We received your request R-00042');
  assert.match(en.html, /notification bell/);
  assert.match(en.html, /Less than a month/);
  assert.match(en.html, /lang="en"/);
  assert.equal(p.plantillaSolicitudRecibida({ idioma: 'fr', ...RESERVA }).asunto, 'Recibimos tu solicitud R-00042');
});

test('cambio de estado: aprobada, rechazada con motivo y devuelta', () => {
  const ap = p.plantillaCambioEstado({ idioma: 'es', estado: 'aprobada', ...RESERVA });
  const re = p.plantillaCambioEstado({ idioma: 'en', estado: 'rechazada', motivoRechazo: 'Equipo en uso', ...RESERVA });
  const de = p.plantillaCambioEstado({ idioma: 'es', estado: 'devuelta', ...RESERVA });
  assert.equal(ap.asunto, 'Reserva R-00042 aprobada');
  assert.match(ap.html, /30 minutos/);
  assert.match(re.html, /Reason for rejection/);
  assert.match(re.texto, /Equipo en uso/);
  assert.equal(de.asunto, 'Devolución registrada: R-00042');
  assert.throws(() => p.plantillaCambioEstado({ estado: 'inventado', ...RESERVA }));
});

test('calificada: con menos de 5 incluye motivo, ítems y observación; con 5 agradece', () => {
  const baja = p.plantillaCambioEstado({
    idioma: 'es',
    estado: 'calificada',
    estrellas: 3,
    motivoCalificacion: 'accesorios_incompletos',
    observacion: 'Faltó la batería',
    itemsAfectados: ['Cámara de ejemplo'],
    ...RESERVA,
  });
  assert.match(baja.html, /Accesorios incompletos/);
  assert.match(baja.html, /Faltó la batería/);
  assert.match(baja.html, /Ítems afectados/);
  assert.match(baja.texto, /★★★☆☆ \(3\/5\)/);

  const perfecta = p.plantillaCambioEstado({ idioma: 'en', estado: 'calificada', estrellas: 5, ...RESERVA });
  assert.match(perfecta.html, /Everything came back in order/);
  assert.doesNotMatch(perfecta.html, /Affected items/);
});

test('bienvenida, aviso, comprobante y recordatorio', () => {
  const b = p.plantillaBienvenida({ idioma: 'es', nombre: 'Ana', correo: 'ana@estud.usfq.edu.ec' });
  assert.match(b.html, /ana@estud\.usfq\.edu\.ec/);
  assert.match(b.html, /Olvidaste tu contraseña/);

  const a = p.plantillaAviso({ idioma: 'es', titulo: 'Aviso de retiro (15 min)', cuerpo: 'Han pasado 15 minutos.' });
  assert.equal(a.asunto, '[Reservas USFQ] Aviso de retiro (15 min)');

  const c = p.plantillaComprobanteSeguridad({ ...RESERVA, estudiante: 'Ana', correoEstudiante: 'ana@estud.usfq.edu.ec' });
  assert.match(c.asunto, /Comprobante de reserva R-00042/);
  assert.match(c.html, /Estudiante/);

  const r = p.plantillaRecordatorioMantenimiento({ items: [{ nombre: 'Lente de ejemplo', serie: 'DEMO-9', nota: 'Limpieza' }] });
  assert.match(r.asunto, /1 ítem sigue en mantenimiento/);
  assert.match(r.texto, /Lente de ejemplo \(DEMO-9\) — Limpieza/);
});

test('las plantillas usan la paleta institucional y un enlace seguro', () => {
  const m = p.plantillaSolicitudRecibida({ idioma: 'es', ...RESERVA, urlApp: 'javascript:alert(1)' });
  assert.match(m.html, /#E11B22/);
  assert.match(m.html, /#fff5ed/);
  assert.match(m.html, /#231F20/);
  assert.doesNotMatch(m.html, /javascript:/);
  assert.match(m.html, /https:\/\/reservas-usfq\.onrender\.com\//);
});
