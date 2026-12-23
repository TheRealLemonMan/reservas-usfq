// Plantillas de correo de Reservas USFQ (HTML responsivo + texto plano), en español (por defecto) o inglés.
// Colores: los mismos valores de client/src/styles/tokens.css, en línea porque los clientes de correo no leen
// variables CSS. Todo texto que viene de la base o del usuario pasa por escapar() antes de entrar al HTML.

const COLORES = {
  primario: '#E11B22', // --color-primario
  marfil: '#fff5ed', // --fondo-marfil
  texto: '#231F20', // --color-texto
  textoSecundario: '#5c5f62', // --color-texto-secundario
  borde: '#d9dadb', // --color-borde
  superficie: '#ffffff', // --color-superficie
  ok: '#1b6b3a', // --estado-ok
  okFondo: '#e3f3e8', // --estado-ok-fondo
  aviso: '#7a4a00', // --estado-aviso
  avisoFondo: '#fbf1df', // --estado-aviso-fondo
  error: '#b3261e', // --estado-error (nunca el rojo primario para errores)
  errorFondo: '#fbecea', // --estado-error-fondo
};

const URL_APP_POR_DEFECTO = 'https://reservas-usfq.onrender.com/';

const TEXTOS = {
  es: {
    marca: 'Reservas USFQ',
    submarca: 'Bodega COCOA · USFQ',
    hola: (n) => (n ? `Hola, ${n}:` : 'Hola:'),
    abrirApp: 'Abrir Reservas USFQ',
    pie: 'Recibes este correo porque tienes una cuenta en Reservas USFQ. También verás cada aviso en la campanita de la app.',
    pieSeguridad: 'Comprobante generado automáticamente por Reservas USFQ al aprobar la reserva.',
    codigo: 'Código',
    retiro: 'Retiro',
    devolucion: 'Devolución',
    duracion: 'Duración',
    motivoReserva: 'Motivo de la reserva',
    equipos: 'Equipos y espacios',
    duraciones: { menos_de_un_mes: 'Menos de un mes', durante_el_semestre: 'Durante el semestre' },
    motivosCalificacion: {
      entrega_tardia: 'Entrega tardía',
      equipo_sucio: 'Equipo sucio o desordenado',
      accesorios_incompletos: 'Accesorios incompletos',
      dano_fisico: 'Daño físico / mal uso',
      otro: 'Otro',
    },
    bienvenida: {
      asunto: 'Tu cuenta de Reservas USFQ está lista',
      titulo: 'Bienvenido a Reservas USFQ',
      cuerpo: 'El equipo de Bodega COCOA creó tu cuenta. Ya puedes reservar equipos y espacios para tus proyectos.',
      acceso: (correo) =>
        `Inicia sesión con tu correo institucional (${correo}) y la contraseña que te entregó el administrador. Si no la tienes, usa «¿Olvidaste tu contraseña?» en la pantalla de inicio.`,
    },
    solicitud: {
      asunto: (c) => `Recibimos tu solicitud ${c}`,
      titulo: 'Tu orden está siendo procesada',
      cuerpo: 'Tu solicitud está en revisión. El administrador de Bodega COCOA la aprobará o te dirá qué cambiar.',
      campanita: 'Puedes seguir el estado en la campanita de notificaciones de la app; también te escribiremos aquí.',
    },
    estados: {
      aprobada: {
        etiqueta: 'Aprobada',
        asunto: (c) => `Reserva ${c} aprobada`,
        titulo: 'Tu reserva fue aprobada',
        cuerpo: 'Acércate a Bodega COCOA a la hora de retiro con tu carné. Si no llegas en 30 minutos, la reserva se cancela automáticamente.',
      },
      rechazada: {
        etiqueta: 'Rechazada',
        asunto: (c) => `Reserva ${c} rechazada`,
        titulo: 'Tu reserva fue rechazada',
        cuerpo: 'El administrador no pudo aprobar esta solicitud. Puedes enviar una nueva desde el catálogo.',
        motivo: 'Motivo del rechazo',
      },
      devuelta: {
        etiqueta: 'Devuelta',
        asunto: (c) => `Devolución registrada: ${c}`,
        titulo: 'Registramos tu devolución',
        cuerpo: 'Gracias por devolver los equipos. La reserva quedó cerrada.',
      },
      calificada: {
        etiqueta: 'Calificada',
        asunto: (c) => `Calificación de tu devolución ${c}`,
        titulo: 'Calificación de tu devolución',
        cuerpo: (e) => `El administrador calificó la devolución con ${e} de 5 estrellas.`,
        motivo: 'Motivo',
        afectados: 'Ítems afectados',
        observacion: 'Observación',
        perfecta: 'Todo llegó en orden. ¡Gracias!',
      },
    },
  },
  en: {
    marca: 'Reservas USFQ',
    submarca: 'Bodega COCOA · USFQ',
    hola: (n) => (n ? `Hi ${n},` : 'Hi,'),
    abrirApp: 'Open Reservas USFQ',
    pie: 'You are receiving this email because you have a Reservas USFQ account. Every notice also appears in the app’s notification bell.',
    pieSeguridad: 'Receipt generated automatically by Reservas USFQ when the reservation was approved.',
    codigo: 'Code',
    retiro: 'Pickup',
    devolucion: 'Return',
    duracion: 'Duration',
    motivoReserva: 'Purpose',
    equipos: 'Equipment and spaces',
    duraciones: { menos_de_un_mes: 'Less than a month', durante_el_semestre: 'During the semester' },
    motivosCalificacion: {
      entrega_tardia: 'Late return',
      equipo_sucio: 'Dirty or untidy equipment',
      accesorios_incompletos: 'Missing accessories',
      dano_fisico: 'Physical damage / misuse',
      otro: 'Other',
    },
    bienvenida: {
      asunto: 'Your Reservas USFQ account is ready',
      titulo: 'Welcome to Reservas USFQ',
      cuerpo: 'The Bodega COCOA team created your account. You can now reserve equipment and spaces for your projects.',
      acceso: (correo) =>
        `Sign in with your institutional email (${correo}) and the password the administrator gave you. If you do not have it, use “Forgot your password?” on the sign-in screen.`,
    },
    solicitud: {
      asunto: (c) => `We received your request ${c}`,
      titulo: 'Your order is being processed',
      cuerpo: 'Your request is under review. The Bodega COCOA administrator will approve it or tell you what to change.',
      campanita: 'You can follow its status in the app’s notification bell; we will also write to you here.',
    },
    estados: {
      aprobada: {
        etiqueta: 'Approved',
        asunto: (c) => `Reservation ${c} approved`,
        titulo: 'Your reservation was approved',
        cuerpo: 'Come to Bodega COCOA at pickup time with your student ID. If you do not arrive within 30 minutes, the reservation is cancelled automatically.',
      },
      rechazada: {
        etiqueta: 'Rejected',
        asunto: (c) => `Reservation ${c} rejected`,
        titulo: 'Your reservation was rejected',
        cuerpo: 'The administrator could not approve this request. You can send a new one from the catalog.',
        motivo: 'Reason for rejection',
      },
      devuelta: {
        etiqueta: 'Returned',
        asunto: (c) => `Return recorded: ${c}`,
        titulo: 'We recorded your return',
        cuerpo: 'Thank you for returning the equipment. The reservation is now closed.',
      },
      calificada: {
        etiqueta: 'Rated',
        asunto: (c) => `Rating for your return ${c}`,
        titulo: 'Rating for your return',
        cuerpo: (e) => `The administrator rated the return ${e} out of 5 stars.`,
        motivo: 'Reason',
        afectados: 'Affected items',
        observacion: 'Note',
        perfecta: 'Everything came back in order. Thank you!',
      },
    },
  },
};

const TONO_ESTADO = {
  aprobada: { color: COLORES.ok, fondo: COLORES.okFondo },
  rechazada: { color: COLORES.error, fondo: COLORES.errorFondo },
  devuelta: { color: COLORES.texto, fondo: COLORES.marfil },
  calificada: { color: COLORES.aviso, fondo: COLORES.avisoFondo },
};

function normalizarIdioma(idioma) {
  return String(idioma || '').toLowerCase().startsWith('en') ? 'en' : 'es';
}

function escapar(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const formateadores = {
  es: new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'full', timeStyle: 'short' }),
  en: new Intl.DateTimeFormat('en-US', { timeZone: 'America/Guayaquil', dateStyle: 'full', timeStyle: 'short' }),
};

function formatearFecha(iso, idioma) {
  if (!iso) return '';
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  return `${formateadores[idioma].format(fecha)} (Quito)`;
}

function urlSegura(url) {
  return /^https?:\/\//i.test(String(url || '')) ? String(url) : URL_APP_POR_DEFECTO;
}

// ---------------------------------------------------------------------------
// Bloques
// ---------------------------------------------------------------------------

function filasDetalle(filas) {
  const visibles = filas.filter(([, valor]) => valor);
  if (visibles.length === 0) return '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 20px;">${visibles
    .map(
      ([etiqueta, valor]) =>
        `<tr><td style="padding:8px 12px 8px 0;border-bottom:1px solid ${COLORES.borde};color:${COLORES.textoSecundario};font-size:14px;vertical-align:top;white-space:nowrap;">${escapar(etiqueta)}</td><td style="padding:8px 0;border-bottom:1px solid ${COLORES.borde};color:${COLORES.texto};font-size:15px;font-weight:600;">${escapar(valor)}</td></tr>`
    )
    .join('')}</table>`;
}

function listaItems(titulo, items) {
  const limpios = (items || []).map((i) => String(i || '').trim()).filter(Boolean);
  if (limpios.length === 0) return '';
  return `<p style="margin:0 0 8px;font-size:14px;font-weight:700;color:${COLORES.texto};">${escapar(titulo)}</p><ul style="margin:0 0 20px;padding-left:20px;color:${COLORES.texto};font-size:15px;line-height:1.6;">${limpios
    .map((i) => `<li>${escapar(i)}</li>`)
    .join('')}</ul>`;
}

function recuadro(texto, tono) {
  if (!texto) return '';
  return `<div style="margin:0 0 20px;padding:14px 16px;border-radius:12px;background:${tono.fondo};color:${tono.color};font-size:15px;line-height:1.5;">${texto}</div>`;
}

function pastilla(etiqueta, tono) {
  return `<span style="display:inline-block;padding:4px 12px;border-radius:999px;background:${tono.fondo};color:${tono.color};font-size:13px;font-weight:700;letter-spacing:0.02em;">${escapar(etiqueta)}</span>`;
}

function layout({ idioma, preencabezado, titulo, contenido, urlApp, pie }) {
  const t = TEXTOS[idioma];
  const url = escapar(urlSegura(urlApp));
  return `<!DOCTYPE html>
<html lang="${idioma}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapar(titulo)}</title>
</head>
<body style="margin:0;padding:0;background:${COLORES.marfil};font-family:Inter,'Segoe UI',Helvetica,Arial,sans-serif;color:${COLORES.texto};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapar(preencabezado)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORES.marfil};">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${COLORES.superficie};border-radius:16px;overflow:hidden;border:1px solid ${COLORES.borde};">
<tr><td style="background:${COLORES.primario};padding:20px 28px;">
<p style="margin:0;font-size:20px;font-weight:800;color:#ffffff;letter-spacing:-0.01em;">${escapar(t.marca)}</p>
<p style="margin:2px 0 0;font-size:13px;color:#ffffff;">${escapar(t.submarca)}</p>
</td></tr>
<tr><td style="padding:28px;">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:${COLORES.texto};">${escapar(titulo)}</h1>
${contenido}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 0;"><tr><td style="border-radius:999px;background:${COLORES.primario};">
<a href="${url}" style="display:inline-block;padding:13px 24px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px;">${escapar(t.abrirApp)}</a>
</td></tr></table>
</td></tr>
<tr><td style="padding:16px 28px 24px;border-top:1px solid ${COLORES.borde};">
<p style="margin:0;font-size:13px;line-height:1.5;color:${COLORES.textoSecundario};">${escapar(pie || t.pie)}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function parrafo(texto) {
  return `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:${COLORES.texto};">${escapar(texto)}</p>`;
}

function textoPlano(lineas) {
  return lineas
    .flat()
    .filter((l) => l !== null && l !== undefined && l !== false)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function detalleReserva(t, idioma, datos) {
  return [
    [t.codigo, datos.codigo],
    [t.retiro, formatearFecha(datos.retiro, idioma)],
    [t.devolucion, formatearFecha(datos.devolucion, idioma)],
    [t.duracion, t.duraciones[datos.duracion] || ''],
    [t.motivoReserva, datos.motivoReserva],
  ];
}

function detallePlano(filas) {
  return filas.filter(([, v]) => v).map(([e, v]) => `${e}: ${v}`);
}

function itemsPlano(titulo, items) {
  const limpios = (items || []).filter(Boolean);
  return limpios.length ? ['', `${titulo}:`, ...limpios.map((i) => `- ${i}`)] : [];
}

// ---------------------------------------------------------------------------
// Plantillas
// ---------------------------------------------------------------------------

/** Bienvenida cuando el admin crea la cuenta. Nunca incluye la contraseña. */
function plantillaBienvenida({ idioma, nombre, correo, urlApp }) {
  const i = normalizarIdioma(idioma);
  const t = TEXTOS[i];
  const b = t.bienvenida;
  const html = layout({
    idioma: i,
    preencabezado: b.cuerpo,
    titulo: b.titulo,
    urlApp,
    contenido: parrafo(t.hola(nombre)) + parrafo(b.cuerpo) + parrafo(b.acceso(correo)),
  });
  const texto = textoPlano([t.hola(nombre), '', b.cuerpo, '', b.acceso(correo), '', `${t.abrirApp}: ${urlSegura(urlApp)}`, '', t.pie]);
  return { asunto: b.asunto, html, texto };
}

/** Solicitud recibida (estado en_revision). */
function plantillaSolicitudRecibida({ idioma, nombre, codigo, retiro, devolucion, duracion, motivoReserva, items, urlApp }) {
  const i = normalizarIdioma(idioma);
  const t = TEXTOS[i];
  const s = t.solicitud;
  const filas = detalleReserva(t, i, { codigo, retiro, devolucion, duracion, motivoReserva });
  const html = layout({
    idioma: i,
    preencabezado: s.asunto(codigo),
    titulo: s.titulo,
    urlApp,
    contenido:
      parrafo(t.hola(nombre)) +
      parrafo(s.cuerpo) +
      filasDetalle(filas) +
      listaItems(t.equipos, items) +
      recuadro(escapar(s.campanita), { color: COLORES.texto, fondo: COLORES.marfil }),
  });
  const texto = textoPlano([
    t.hola(nombre), '', s.titulo, s.cuerpo, '', detallePlano(filas), itemsPlano(t.equipos, items), '', s.campanita, '',
    `${t.abrirApp}: ${urlSegura(urlApp)}`, '', t.pie,
  ]);
  return { asunto: s.asunto(codigo), html, texto };
}

/**
 * Cambio de estado: 'aprobada' | 'rechazada' | 'devuelta' | 'calificada'.
 * Rechazada lleva `motivoRechazo`; calificada lleva `estrellas` y, si es menor a 5, `motivoCalificacion`,
 * `itemsAfectados` y `observacion`.
 */
function plantillaCambioEstado(datos) {
  const i = normalizarIdioma(datos.idioma);
  const t = TEXTOS[i];
  const estado = TEXTOS.es.estados[datos.estado] ? datos.estado : null;
  if (!estado) throw new Error(`Estado de correo no soportado: ${datos.estado}`);
  const e = t.estados[estado];
  const tono = TONO_ESTADO[estado];
  const filas = detalleReserva(t, i, datos);

  let extraHtml = '';
  let extraPlano = [];
  let cuerpo = typeof e.cuerpo === 'function' ? '' : e.cuerpo;

  if (estado === 'rechazada' && datos.motivoRechazo) {
    extraHtml = recuadro(`<strong>${escapar(e.motivo)}:</strong> ${escapar(datos.motivoRechazo)}`, tono);
    extraPlano = [`${e.motivo}: ${datos.motivoRechazo}`];
  }

  if (estado === 'calificada') {
    const estrellas = Math.max(1, Math.min(5, Math.round(Number(datos.estrellas) || 0)));
    cuerpo = e.cuerpo(estrellas);
    const visual = '★'.repeat(estrellas) + '☆'.repeat(5 - estrellas);
    if (estrellas < 5) {
      const motivo = t.motivosCalificacion[datos.motivoCalificacion] || '';
      const partes = [
        motivo && `<strong>${escapar(e.motivo)}:</strong> ${escapar(motivo)}`,
        datos.observacion && `<strong>${escapar(e.observacion)}:</strong> ${escapar(datos.observacion)}`,
      ].filter(Boolean);
      extraHtml =
        `<p style="margin:0 0 12px;font-size:24px;letter-spacing:2px;color:${tono.color};" aria-label="${estrellas}/5">${visual}</p>` +
        recuadro(partes.join('<br>'), tono) +
        listaItems(e.afectados, datos.itemsAfectados);
      extraPlano = [
        `${visual} (${estrellas}/5)`,
        motivo && `${e.motivo}: ${motivo}`,
        datos.observacion && `${e.observacion}: ${datos.observacion}`,
        ...itemsPlano(e.afectados, datos.itemsAfectados),
      ].filter(Boolean);
    } else {
      extraHtml =
        `<p style="margin:0 0 12px;font-size:24px;letter-spacing:2px;color:${COLORES.ok};" aria-label="5/5">${visual}</p>` +
        recuadro(escapar(e.perfecta), TONO_ESTADO.aprobada);
      extraPlano = [`${visual} (5/5)`, e.perfecta];
    }
  }

  const html = layout({
    idioma: i,
    preencabezado: e.asunto(datos.codigo),
    titulo: e.titulo,
    urlApp: datos.urlApp,
    contenido:
      `<p style="margin:0 0 16px;">${pastilla(e.etiqueta, tono)}</p>` +
      parrafo(t.hola(datos.nombre)) +
      parrafo(cuerpo) +
      extraHtml +
      filasDetalle(filas) +
      (estado === 'calificada' ? '' : listaItems(t.equipos, datos.items)),
  });
  const texto = textoPlano([
    t.hola(datos.nombre), '', `${e.titulo} — ${e.etiqueta}`, cuerpo, '', extraPlano, extraPlano.length ? '' : null,
    detallePlano(filas), estado === 'calificada' ? [] : itemsPlano(t.equipos, datos.items), '',
    `${t.abrirApp}: ${urlSegura(datos.urlApp)}`, '', t.pie,
  ]);
  return { asunto: e.asunto(datos.codigo), html, texto };
}

/** Aviso genérico a partir del texto bilingüe de una notificación (15 min, vencida, bloqueo, daño). */
function plantillaAviso({ idioma, nombre, titulo, cuerpo, urlApp }) {
  const i = normalizarIdioma(idioma);
  const t = TEXTOS[i];
  const html = layout({
    idioma: i,
    preencabezado: cuerpo,
    titulo,
    urlApp,
    contenido: parrafo(t.hola(nombre)) + recuadro(escapar(cuerpo), TONO_ESTADO.calificada),
  });
  const texto = textoPlano([t.hola(nombre), '', titulo, cuerpo, '', `${t.abrirApp}: ${urlSegura(urlApp)}`, '', t.pie]);
  return { asunto: `[Reservas USFQ] ${titulo}`, html, texto };
}

/** Comprobante para los contactos de Seguridad al aprobar (D4). Siempre en español: es personal de la USFQ. */
function plantillaComprobanteSeguridad({ codigo, estudiante, correoEstudiante, retiro, devolucion, duracion, items, urlApp }) {
  const t = TEXTOS.es;
  const filas = [
    [t.codigo, codigo],
    ['Estudiante', estudiante],
    ['Correo', correoEstudiante],
    [t.retiro, formatearFecha(retiro, 'es')],
    [t.devolucion, formatearFecha(devolucion, 'es')],
    [t.duracion, t.duraciones[duracion] || ''],
  ];
  const titulo = `Comprobante de reserva ${codigo}`;
  const cuerpo = 'Bodega COCOA aprobó esta reserva. La persona indicada puede retirar los siguientes equipos o usar estos espacios en el horario aprobado.';
  const html = layout({
    idioma: 'es',
    preencabezado: titulo,
    titulo,
    urlApp,
    pie: t.pieSeguridad,
    contenido: `<p style="margin:0 0 16px;">${pastilla('Aprobada', TONO_ESTADO.aprobada)}</p>` + parrafo(cuerpo) + filasDetalle(filas) + listaItems(t.equipos, items),
  });
  const texto = textoPlano([titulo, '', cuerpo, '', detallePlano(filas), itemsPlano(t.equipos, items), '', t.pieSeguridad]);
  return { asunto: `[Reservas USFQ] ${titulo}`, html, texto };
}

/** Recordatorio mensual de ítems en mantenimiento para los admins (D15). */
function plantillaRecordatorioMantenimiento({ items, urlApp }) {
  const t = TEXTOS.es;
  const lineas = (items || []).map((i) => [i.nombre, i.serie && `(${i.serie})`, i.nota && `— ${i.nota}`].filter(Boolean).join(' '));
  const titulo = `${lineas.length} ${lineas.length === 1 ? 'ítem sigue' : 'ítems siguen'} en mantenimiento`;
  const cuerpo = 'Este es el recordatorio mensual de Bodega COCOA. Revisa si ya puedes volver a marcarlos como disponibles en la pestaña Inventario.';
  const html = layout({
    idioma: 'es',
    preencabezado: titulo,
    titulo,
    urlApp,
    contenido: parrafo(cuerpo) + listaItems('En mantenimiento', lineas),
  });
  const texto = textoPlano([titulo, '', cuerpo, itemsPlano('En mantenimiento', lineas), '', `${t.abrirApp}: ${urlSegura(urlApp)}`]);
  return { asunto: `[Reservas USFQ] Recordatorio: ${titulo}`, html, texto };
}

module.exports = {
  COLORES,
  normalizarIdioma,
  escapar,
  formatearFecha,
  plantillaBienvenida,
  plantillaSolicitudRecibida,
  plantillaCambioEstado,
  plantillaAviso,
  plantillaComprobanteSeguridad,
  plantillaRecordatorioMantenimiento,
};
