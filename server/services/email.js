// Envío de correos por SMTP genérico (Gmail con contraseña de aplicación, Brevo, Resend SMTP, SMTP institucional).
// Las credenciales salen solo de variables de entorno: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS y EMAIL_FROM.
// Si faltan, el envío se omite con un aviso en consola: la reserva o el registro siguen sin error (DT-03).
const nodemailer = require('nodemailer');

const VARIABLES_SMTP = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM'];
// Puertos con TLS directo. El resto (587, 2525, 2587) usa STARTTLS obligatorio. El plan gratuito de Render bloquea
// 25, 465 y 587: allí hay que usar 2525 (Brevo, SendGrid, Mailgun) o 2465 (Resend).
const PUERTOS_TLS_DIRECTO = new Set([465, 2465]);

let transporte = null;
let transporteDe = '';
let avisoMostrado = false;

function variablesFaltantes(env = process.env) {
  return VARIABLES_SMTP.filter((nombre) => !String(env[nombre] || '').trim());
}

function correoConfigurado(env = process.env) {
  return variablesFaltantes(env).length === 0;
}

/** Muestra una sola vez el aviso de envío desactivado. Devuelve true si el correo está configurado. */
function avisarSiDesactivado() {
  if (correoConfigurado()) return true;
  if (!avisoMostrado) {
    console.warn(
      `[correo] Envío desactivado: faltan ${variablesFaltantes().join(', ')} en el entorno. ` +
        'Las notificaciones siguen en la app; configura SMTP_* para enviar correos (ver server/.env.example).'
    );
    avisoMostrado = true;
  }
  return false;
}

function crearTransporte(env = process.env) {
  const puerto = Number(env.SMTP_PORT);
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: puerto,
    secure: PUERTOS_TLS_DIRECTO.has(puerto),
    requireTLS: !PUERTOS_TLS_DIRECTO.has(puerto),
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
}

function obtenerTransporte() {
  const clave = `${process.env.SMTP_HOST}|${process.env.SMTP_PORT}|${process.env.SMTP_USER}`;
  if (!transporte || transporteDe !== clave) {
    transporte = crearTransporte();
    transporteDe = clave;
  }
  return transporte;
}

/**
 * Envía un correo. Nunca lanza: devuelve { enviado, omitido, error }.
 * `opciones.transporte` permite inyectar un transporte de prueba (jsonTransport) en los tests.
 */
async function enviarCorreo({ para, asunto, html, texto }, opciones = {}) {
  const destinatarios = (Array.isArray(para) ? para : [para]).map((c) => String(c || '').trim()).filter(Boolean);
  if (destinatarios.length === 0) {
    return { enviado: false, omitido: true, motivo: 'sin_destinatario' };
  }

  const transporteUsado = opciones.transporte || (avisarSiDesactivado() ? obtenerTransporte() : null);
  if (!transporteUsado) {
    return { enviado: false, omitido: true, motivo: 'smtp_no_configurado' };
  }

  try {
    const info = await transporteUsado.sendMail({
      from: opciones.remitente || process.env.EMAIL_FROM,
      to: destinatarios.join(', '),
      subject: asunto,
      html,
      text: texto,
    });
    return { enviado: true, omitido: false, info };
  } catch (err) {
    // Sin el correo del destinatario ni el cuerpo: el log no debe guardar datos personales.
    console.error(`[correo] No se pudo enviar «${asunto}»: ${err.code || ''} ${err.message}`.trim());
    return { enviado: false, omitido: false, error: err };
  }
}

/**
 * Dispara el envío en segundo plano: no retrasa la respuesta HTTP y nunca rompe el flujo.
 * `alEnviar` corre solo si el correo salió (por ejemplo, para marcar email_sent en la notificación).
 */
function enviarEnSegundoPlano(mensaje, alEnviar) {
  setImmediate(async () => {
    try {
      const resultado = await enviarCorreo(mensaje);
      if (resultado.enviado && typeof alEnviar === 'function') await alEnviar(resultado);
    } catch (err) {
      console.error('[correo] Error en segundo plano:', err.message);
    }
  });
}

module.exports = {
  VARIABLES_SMTP,
  variablesFaltantes,
  correoConfigurado,
  avisarSiDesactivado,
  crearTransporte,
  enviarCorreo,
  enviarEnSegundoPlano,
};
