const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const { createClient } = require('@supabase/supabase-js');
const { enviarCorreo, correoConfigurado, avisarSiDesactivado } = require('./services/email');
const plantillas = require('./services/plantillasCorreo');

const PORT = Number(process.env.PORT) || 3001;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
// Enlace del botón de los correos: APP_URL o, si falta, el primer origen de CLIENT_URL.
const APP_URL = (process.env.APP_URL || CLIENT_URL.split(',')[0] || '').trim() || 'https://reservas-usfq.onrender.com/';

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in server/.env');
  process.exit(1);
}

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const app = express();

const allowedOrigins = CLIENT_URL.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json());

// ---------------------------------------------------------------------------
// Constants & Helpers
// ---------------------------------------------------------------------------

const QUITO_TZ = 'America/Guayaquil';
const WORKDAY_NAMES = new Set(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
const SCHEDULE_START_MINUTES = 8 * 60; // 08:00
const SCHEDULE_END_MINUTES = 17 * 60 + 20; // 17:20
const BUFFER_MS = 30 * 60 * 1000; // 30 minutes (D7)
const PICKUP_WARNING_MS = 15 * 60 * 1000; // 15 minutes (D8)
const PICKUP_EXPIRE_MS = 30 * 60 * 1000; // 30 minutes (D8)
const LATE_BLOCK_DAYS = 14; // 2 weeks (D13)
const BLOCKING_RESERVATION_STATUSES = ['aprobada', 'retirada', 'devolucion_tardia'];
const ALLOWED_EMAIL_REGEX = /^[a-z0-9._%+-]+@(?:estud\.)?usfq\.edu\.ec$/i;
const VALID_ROLES = new Set(['usuario', 'admin']);
const VALID_DURATIONS = new Set(['menos_de_un_mes', 'durante_el_semestre']);
const VALID_ITEM_TYPES = new Set(['asset', 'stock', 'kit', 'space']);
const ALLOWED_STATUS_TRANSITIONS = {
  retirada: new Set(['aprobada']),
  devuelta: new Set(['retirada', 'devolucion_tardia']),
  cancelada: new Set(['en_revision', 'aprobada', 'retirada']),
};

const quitoPartsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: QUITO_TZ,
  weekday: 'short',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const quitoDisplayFormatter = new Intl.DateTimeFormat('es-EC', {
  timeZone: QUITO_TZ,
  dateStyle: 'short',
  timeStyle: 'short',
});

function getQuitoTimeParts(date) {
  const parts = quitoPartsFormatter.formatToParts(date);
  const map = {};
  for (const part of parts) {
    map[part.type] = part.value;
  }
  const hour = Number(map.hour);
  const minute = Number(map.minute);
  return {
    weekday: map.weekday,
    hour,
    minute,
    totalMinutes: hour * 60 + minute,
  };
}

function formatQuitoDisplay(isoString) {
  return quitoDisplayFormatter.format(new Date(isoString));
}

function parseTimeToMinutes(hhmm) {
  if (typeof hhmm !== 'string') return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function isWithinSchedule(date, customSchedule = null) {
  const { weekday, totalMinutes } = getQuitoTimeParts(date);
  if (customSchedule && typeof customSchedule === 'object') {
    if (customSchedule.allow_outside_hours === true) {
      return true;
    }
    const allowedDays = Array.isArray(customSchedule.days)
      ? new Set(customSchedule.days)
      : WORKDAY_NAMES;
    const startMin = parseTimeToMinutes(customSchedule.start) ?? SCHEDULE_START_MINUTES;
    const endMin = parseTimeToMinutes(customSchedule.end) ?? SCHEDULE_END_MINUTES;
    return allowedDays.has(weekday) && totalMinutes >= startMin && totalMinutes <= endMin;
  }
  return (
    WORKDAY_NAMES.has(weekday) &&
    totalMinutes >= SCHEDULE_START_MINUTES &&
    totalMinutes <= SCHEDULE_END_MINUTES
  );
}

function isProfessorProfile(profile) {
  return (
    Array.isArray(profile?.admin_notes) &&
    profile.admin_notes.some((note) => String(note).toLowerCase().includes('profesor'))
  );
}

function isProfileBlocked(profile) {
  return Boolean(profile?.blocked_until && new Date(profile.blocked_until) > new Date());
}

async function createNotification({
  userId,
  reservationId = null,
  type,
  titleEs,
  bodyEs,
  titleEn,
  bodyEn,
  correo = null,
}) {
  const { data, error } = await supabaseAdmin
    .from('notifications')
    .insert({
      user_id: userId,
      reservation_id: reservationId,
      type,
      title_es: titleEs,
      body_es: bodyEs,
      title_en: titleEn,
      body_en: bodyEn,
      is_read: false,
      email_sent: false,
    })
    .select('*')
    .single();

  if (error) {
    console.error(`Failed to insert notification (${type}):`, error.message);
    return null;
  }
  if (correo) programarCorreo({ userId, notificacion: data }, correo);
  return data;
}

// ---------------------------------------------------------------------------
// Correo (DT-03). Todo corre en segundo plano: nunca retrasa ni rompe la respuesta HTTP. Sin SMTP_* el
// envío se omite con un aviso en consola y las notificaciones siguen en la app.
// ---------------------------------------------------------------------------

const IDIOMAS_CORREO = new Set(['es', 'en']);

// El idioma del usuario se guarda en user_metadata.idioma de Supabase Auth (sin cambiar el esquema). Lo fija el
// cliente al enviar una solicitud; sin dato, español.
async function idiomaDeUsuario(userId) {
  try {
    const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
    const idioma = data?.user?.user_metadata?.idioma;
    return IDIOMAS_CORREO.has(idioma) ? idioma : 'es';
  } catch {
    return 'es';
  }
}

async function guardarIdiomaUsuario(userId, idioma) {
  if (!IDIOMAS_CORREO.has(idioma)) return;
  try {
    const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
    const meta = data?.user?.user_metadata || {};
    if (meta.idioma === idioma) return;
    await supabaseAdmin.auth.admin.updateUserById(userId, { user_metadata: { ...meta, idioma } });
  } catch (err) {
    console.error('[correo] No se pudo guardar el idioma del usuario:', err.message);
  }
}

function textoItemCorreo(item) {
  const serie = item.assets?.serial_number ? ` (${item.assets.serial_number})` : '';
  const cantidad = Number(item.quantity) > 1 ? ` × ${item.quantity}` : '';
  return `${nombreItemReserva(item)}${serie}${cantidad}`;
}

async function cargarReservaParaCorreo(reservationId) {
  const { data, error } = await supabaseAdmin
    .from('reservations')
    .select('*, reservation_items(*)')
    .eq('id', reservationId)
    .maybeSingle();
  if (error || !data) throw new Error(error?.message || 'Reserva no encontrada');
  const [reserva] = await adjuntarNombresItems([data]);
  return {
    codigo: reserva.code,
    retiro: reserva.pickup_at,
    devolucion: reserva.return_at,
    duracion: reserva.duration_type,
    motivoReserva: reserva.reason_note,
    items: (reserva.reservation_items || []).map(textoItemCorreo),
    userId: reserva.user_id,
  };
}

/**
 * Prepara y envía el correo de un usuario en segundo plano.
 * `correo`: true = aviso genérico con el texto de la notificación; función = plantilla propia, recibe
 * { idioma, nombre, correo, urlApp } y devuelve { asunto, html, texto } (o null para no enviar).
 * Si el correo sale y hay notificación, se marca email_sent = true.
 */
function programarCorreo({ userId, notificacion = null }, correo) {
  if (!avisarSiDesactivado()) return;
  setImmediate(async () => {
    try {
      const { data: perfil } = await supabaseAdmin
        .from('profiles')
        .select('email, full_name, is_active')
        .eq('id', userId)
        .maybeSingle();
      if (!perfil?.email || perfil.is_active === false) return;

      const idioma = await idiomaDeUsuario(userId);
      const contexto = { idioma, nombre: perfil.full_name, correo: perfil.email, urlApp: APP_URL };
      const mensaje =
        correo === true
          ? plantillas.plantillaAviso({
              ...contexto,
              titulo: idioma === 'en' ? notificacion?.title_en : notificacion?.title_es,
              cuerpo: idioma === 'en' ? notificacion?.body_en : notificacion?.body_es,
            })
          : await correo(contexto);
      if (!mensaje) return;

      const resultado = await enviarCorreo({ para: perfil.email, asunto: mensaje.asunto, html: mensaje.html, texto: mensaje.texto });
      if (resultado.enviado && notificacion?.id) {
        await supabaseAdmin.from('notifications').update({ email_sent: true }).eq('id', notificacion.id);
      }
    } catch (err) {
      console.error(`[correo] No se pudo preparar el correo (${notificacion?.type || 'cuenta'}):`, err.message);
    }
  });
}

/** Comprobante de una reserva aprobada para los contactos de Seguridad (D4): un correo por contacto. */
function enviarComprobanteSeguridad(reservationId, contactos) {
  if (!contactos?.length || !avisarSiDesactivado()) return;
  setImmediate(async () => {
    try {
      const datos = await cargarReservaParaCorreo(reservationId);
      const { data: perfil } = await supabaseAdmin
        .from('profiles')
        .select('email, full_name')
        .eq('id', datos.userId)
        .maybeSingle();
      const mensaje = plantillas.plantillaComprobanteSeguridad({
        ...datos,
        estudiante: perfil?.full_name,
        correoEstudiante: perfil?.email,
        urlApp: APP_URL,
      });
      for (const contacto of contactos) {
        await enviarCorreo({ para: contacto.email, asunto: mensaje.asunto, html: mensaje.html, texto: mensaje.texto });
      }
    } catch (err) {
      console.error('[correo] No se pudo enviar el comprobante a Seguridad:', err.message);
    }
  });
}

async function fetchConflictingReservations(pickupDate, returnDate, excludeReservationId = null) {
  const windowStart = new Date(pickupDate.getTime() - BUFFER_MS).toISOString();
  const windowEnd = new Date(returnDate.getTime() + BUFFER_MS).toISOString();

  let query = supabaseAdmin
    .from('reservations')
    .select('id, code, pickup_at, return_at, status, reservation_items(*)')
    .in('status', BLOCKING_RESERVATION_STATUSES)
    .lt('pickup_at', windowEnd)
    .gt('return_at', windowStart);

  if (excludeReservationId) {
    query = query.neq('id', excludeReservationId);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

/**
 * Validates requested items against catalog status, professor-only rules,
 * custom space schedules, and 30-minute buffer overlaps.
 */
async function validateReservationItemsAndConflicts({
  items,
  pickupDate,
  returnDate,
  profile,
  excludeReservationId = null,
}) {
  const errors = [];
  const assignedItems = [];

  if (!Array.isArray(items) || items.length === 0) {
    return {
      statusCode: 400,
      errors: [
        {
          code: 'EMPTY_ITEMS',
          message_es: 'Debes incluir al menos un ítem o espacio en la reserva.',
          message_en: 'You must include at least one item or space in the reservation.',
        },
      ],
      assignedItems,
    };
  }

  const spaceCount = items.filter((item) => item?.item_type === 'space').length;
  if (spaceCount > 0 && !isProfessorProfile(profile)) {
    return {
      statusCode: 403,
      errors: [
        {
          code: 'PROFESSOR_REQUIRED',
          message_es: 'Solo los profesores pueden reservar espacios.',
          message_en: 'Only professors can reserve spaces.',
        },
      ],
      assignedItems,
    };
  }

  if (spaceCount > 1) {
    errors.push({
      code: 'MULTIPLE_SPACES',
      message_es: 'Solo puedes reservar un espacio por solicitud.',
      message_en: 'You can only reserve one space per request.',
    });
  }

  const conflicts = await fetchConflictingReservations(
    pickupDate,
    returnDate,
    excludeReservationId
  );

  const reservedAssetIds = new Set();
  const reservedSpaceIds = new Set();
  const reservedStockById = new Map();
  const reservedKitsById = new Map();

  for (const res of conflicts) {
    for (const ri of res.reservation_items || []) {
      if (ri.item_type === 'asset' && ri.asset_id) {
        reservedAssetIds.add(Number(ri.asset_id));
      } else if (ri.item_type === 'space' && ri.space_id) {
        reservedSpaceIds.add(Number(ri.space_id));
      } else if (ri.item_type === 'stock' && ri.stock_item_id) {
        const key = Number(ri.stock_item_id);
        reservedStockById.set(key, (reservedStockById.get(key) || 0) + (ri.quantity || 1));
      } else if (ri.item_type === 'kit' && ri.kit_id) {
        const key = Number(ri.kit_id);
        reservedKitsById.set(key, (reservedKitsById.get(key) || 0) + (ri.quantity || 1));
      }
    }
  }

  let hasConflict = false;
  let hasBadSchedule = false;

  for (const rawItem of items) {
    const itemType = rawItem?.item_type;
    const quantity = Number(rawItem?.quantity ?? 1);

    if (!VALID_ITEM_TYPES.has(itemType)) {
      errors.push({
        code: 'INVALID_ITEM_TYPE',
        message_es: `Tipo de ítem inválido: ${itemType}.`,
        message_en: `Invalid item type: ${itemType}.`,
      });
      continue;
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      errors.push({
        code: 'INVALID_QUANTITY',
        message_es: 'La cantidad debe ser un número entero mayor a 0.',
        message_en: 'Quantity must be a positive integer.',
      });
      continue;
    }

    if (itemType === 'space') {
      if (!rawItem.space_id) {
        errors.push({
          code: 'MISSING_SPACE_ID',
          message_es: 'Falta space_id en el ítem de espacio.',
          message_en: 'Missing space_id for space item.',
        });
        continue;
      }
      if (quantity !== 1) {
        errors.push({
          code: 'INVALID_SPACE_QUANTITY',
          message_es: 'La cantidad para un espacio debe ser 1.',
          message_en: 'Quantity for a space must be 1.',
        });
        continue;
      }

      const { data: space, error: spaceErr } = await supabaseAdmin
        .from('spaces')
        .select('*')
        .eq('id', rawItem.space_id)
        .maybeSingle();

      if (spaceErr) throw spaceErr;
      if (!space) {
        errors.push({
          code: 'SPACE_NOT_FOUND',
          message_es: `Espacio #${rawItem.space_id} no encontrado.`,
          message_en: `Space #${rawItem.space_id} not found.`,
        });
        continue;
      }

      if (space.status !== 'disponible') {
        hasConflict = true;
        const noteSuffix =
          space.status === 'mantenimiento' && space.maintenance_note
            ? ` (${space.maintenance_note})`
            : '';
        errors.push({
          code: 'SPACE_UNAVAILABLE',
          message_es: `El espacio "${space.name}" no está disponible${noteSuffix}.`,
          message_en: `Space "${space.name}" is not available${noteSuffix}.`,
        });
        continue;
      }

      if (!isWithinSchedule(pickupDate, space.custom_schedule) || !isWithinSchedule(returnDate, space.custom_schedule)) {
        hasBadSchedule = true;
        errors.push({
          code: 'OUTSIDE_SPACE_SCHEDULE',
          message_es: `El horario elegido está fuera del horario permitido para "${space.name}".`,
          message_en: `The selected time is outside the allowed schedule for "${space.name}".`,
        });
        continue;
      }

      if (reservedSpaceIds.has(Number(space.id))) {
        hasConflict = true;
        errors.push({
          code: 'SPACE_CONFLICT',
          message_es: `El espacio "${space.name}" ya está reservado o dentro del margen de 30 minutos.`,
          message_en: `Space "${space.name}" is already reserved or within the 30-minute buffer.`,
        });
        continue;
      }

      reservedSpaceIds.add(Number(space.id));
      assignedItems.push({ ...rawItem, quantity: 1 });
    } else {
      // Standard equipment schedule check (Mon-Fri 08:00-17:20 Quito)
      if (!isWithinSchedule(pickupDate) || !isWithinSchedule(returnDate)) {
        hasBadSchedule = true;
        errors.push({
          code: 'OUTSIDE_SCHEDULE',
          message_es: 'Los retiros y devoluciones solo se permiten de lunes a viernes de 8:00 a 17:20 (hora de Quito).',
          message_en: 'Pickups and returns are only allowed Monday to Friday from 8:00 to 17:20 (Quito time).',
        });
        continue;
      }

      if (itemType === 'asset') {
        if (rawItem.asset_id) {
          const { data: asset, error: assetErr } = await supabaseAdmin
            .from('assets')
            .select('*')
            .eq('id', rawItem.asset_id)
            .maybeSingle();

          if (assetErr) throw assetErr;
          if (!asset) {
            errors.push({
              code: 'ASSET_NOT_FOUND',
              message_es: `Unidad #${rawItem.asset_id} no encontrada.`,
              message_en: `Asset #${rawItem.asset_id} not found.`,
            });
            continue;
          }
          if (asset.status !== 'disponible') {
            hasConflict = true;
            const noteSuffix =
              asset.status === 'mantenimiento' && asset.maintenance_note
                ? ` (${asset.maintenance_note})`
                : '';
            errors.push({
              code: 'ASSET_UNAVAILABLE',
              message_es: `El equipo "${asset.name}" no está disponible${noteSuffix}.`,
              message_en: `Equipment "${asset.name}" is not available${noteSuffix}.`,
            });
            continue;
          }
          if (reservedAssetIds.has(Number(asset.id))) {
            hasConflict = true;
            errors.push({
              code: 'ASSET_CONFLICT',
              message_es: `La unidad "${asset.name}" ya está reservada o dentro del margen de 30 minutos.`,
              message_en: `Asset "${asset.name}" is already reserved or within the 30-minute buffer.`,
            });
            continue;
          }

          reservedAssetIds.add(Number(asset.id));
          assignedItems.push({
            ...rawItem,
            product_id: rawItem.product_id || asset.product_id,
            asset_id: asset.id,
            quantity: 1,
          });
        } else if (rawItem.product_id) {
          const { data: candidates, error: candErr } = await supabaseAdmin
            .from('assets')
            .select('*')
            .eq('product_id', rawItem.product_id)
            .eq('status', 'disponible')
            .order('id', { ascending: true });

          if (candErr) throw candErr;
          const freeUnits = (candidates || []).filter((a) => !reservedAssetIds.has(Number(a.id)));

          if (freeUnits.length < quantity) {
            hasConflict = true;
            errors.push({
              code: 'INSUFFICIENT_ASSETS',
              message_es: `No hay suficientes unidades disponibles para el producto #${rawItem.product_id} en ese horario.`,
              message_en: `Not enough available units for product #${rawItem.product_id} in that time slot.`,
            });
            continue;
          }

          for (let i = 0; i < quantity; i++) {
            const chosen = freeUnits[i];
            reservedAssetIds.add(Number(chosen.id));
            assignedItems.push({
              item_type: 'asset',
              product_id: chosen.product_id,
              asset_id: chosen.id,
              quantity: 1,
            });
          }
        } else {
          errors.push({
            code: 'MISSING_ASSET_OR_PRODUCT_ID',
            message_es: 'Debes indicar asset_id o product_id para ítems serializados.',
            message_en: 'You must provide asset_id or product_id for serialized items.',
          });
        }
      } else if (itemType === 'stock') {
        let stockQuery = supabaseAdmin.from('stock_items').select('*');
        if (rawItem.stock_item_id) {
          stockQuery = stockQuery.eq('id', rawItem.stock_item_id);
        } else if (rawItem.product_id) {
          stockQuery = stockQuery.eq('product_id', rawItem.product_id);
        } else {
          errors.push({
            code: 'MISSING_STOCK_ID',
            message_es: 'Debes indicar stock_item_id o product_id.',
            message_en: 'You must provide stock_item_id or product_id.',
          });
          continue;
        }

        const { data: stockRow, error: stockErr } = await stockQuery.limit(1).maybeSingle();
        if (stockErr) throw stockErr;
        if (!stockRow) {
          errors.push({
            code: 'STOCK_NOT_FOUND',
            message_es: 'Ítem de stock no encontrado.',
            message_en: 'Stock item not found.',
          });
          continue;
        }

        const alreadyReserved = reservedStockById.get(Number(stockRow.id)) || 0;
        const available = Number(stockRow.quantity) - alreadyReserved;
        if (available < quantity) {
          hasConflict = true;
          errors.push({
            code: 'INSUFFICIENT_STOCK',
            message_es: `Stock insuficiente para "${stockRow.name}" (disponible: ${Math.max(0, available)}).`,
            message_en: `Insufficient stock for "${stockRow.name}" (available: ${Math.max(0, available)}).`,
          });
          continue;
        }

        reservedStockById.set(Number(stockRow.id), alreadyReserved + quantity);
        assignedItems.push({
          ...rawItem,
          stock_item_id: stockRow.id,
          product_id: rawItem.product_id || stockRow.product_id,
          quantity,
        });
      } else if (itemType === 'kit') {
        if (!rawItem.kit_id) {
          errors.push({
            code: 'MISSING_KIT_ID',
            message_es: 'Falta kit_id en el ítem de kit.',
            message_en: 'Missing kit_id for kit item.',
          });
          continue;
        }

        const { data: kit, error: kitErr } = await supabaseAdmin
          .from('kits')
          .select('*, kit_items(*)')
          .eq('id', rawItem.kit_id)
          .maybeSingle();

        if (kitErr) throw kitErr;
        if (!kit) {
          errors.push({
            code: 'KIT_NOT_FOUND',
            message_es: `Kit #${rawItem.kit_id} no encontrado.`,
            message_en: `Kit #${rawItem.kit_id} not found.`,
          });
          continue;
        }

        const kitCapacity = Number(kit.available_count ?? kit.total_count ?? 1);
        const alreadyReserved = reservedKitsById.get(Number(kit.id)) || 0;
        const remaining = kitCapacity - alreadyReserved;

        if (remaining < quantity) {
          hasConflict = true;
          errors.push({
            code: 'KIT_CONFLICT',
            message_es: `El kit "${kit.name}" no tiene suficientes unidades disponibles en ese horario.`,
            message_en: `Kit "${kit.name}" does not have enough available units in that time slot.`,
          });
          continue;
        }

        // Check specific pinned assets inside the kit if any are set
        let pinnedConflict = false;
        for (const ki of kit.kit_items || []) {
          if (ki.asset_id && reservedAssetIds.has(Number(ki.asset_id))) {
            pinnedConflict = true;
            break;
          }
        }
        if (pinnedConflict) {
          hasConflict = true;
          errors.push({
            code: 'KIT_ASSET_CONFLICT',
            message_es: `Uno de los equipos del kit "${kit.name}" ya está reservado en ese horario.`,
            message_en: `One of the items in kit "${kit.name}" is already reserved in that time slot.`,
          });
          continue;
        }

        reservedKitsById.set(Number(kit.id), alreadyReserved + quantity);
        for (const ki of kit.kit_items || []) {
          if (ki.asset_id) reservedAssetIds.add(Number(ki.asset_id));
        }

        assignedItems.push({ ...rawItem, kit_id: kit.id, quantity });
      }
    }
  }

  let statusCode = 200;
  if (errors.length > 0) {
    statusCode = hasConflict && !hasBadSchedule ? 409 : 400;
  }

  return { statusCode, errors, assignedItems };
}

// ---------------------------------------------------------------------------
// Auth Middlewares
// ---------------------------------------------------------------------------

async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Token de autorización requerido.',
        error_en: 'Authorization Bearer token required.',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        error: 'Token vacío.',
        error_en: 'Empty Bearer token.',
      });
    }

    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({
        error: 'Sesión inválida o expirada.',
        error_en: 'Invalid or expired session.',
      });
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileError) {
      return res.status(500).json({ error: profileError.message });
    }
    if (!profile) {
      return res.status(401).json({
        error: 'Perfil de usuario no encontrado.',
        error_en: 'User profile not found.',
      });
    }
    if (!profile.is_active) {
      return res.status(403).json({
        error: 'Tu cuenta está desactivada. Contacta al administrador.',
        error_en: 'Your account is deactivated. Contact the administrator.',
      });
    }

    req.user = data.user;
    req.profile = profile;
    return next();
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

function requireAdmin(req, res, next) {
  if (req.profile?.role !== 'admin') {
    return res.status(403).json({
      error: 'Acceso restringido a administradores.',
      error_en: 'Administrator access required.',
    });
  }
  return next();
}

// ---------------------------------------------------------------------------
// Public & Authenticated Routes
// ---------------------------------------------------------------------------

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    status: 'ok',
    service: 'reservas-usfq-server',
    email: correoConfigurado(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/me', requireAuth, (req, res) => {
  res.json({
    profile: req.profile,
    isProfessor: isProfessorProfile(req.profile),
    isBlocked: isProfileBlocked(req.profile),
  });
});

// ---------------------------------------------------------------------------
// Admin: User Management (Rules D17, D18)
// ---------------------------------------------------------------------------

app.post('/api/admin/users', requireAuth, requireAdmin, async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const fullName = String(req.body?.full_name ?? req.body?.fullName ?? '').trim();
    const role = String(req.body?.role || 'usuario').trim();
    const rawNotes = req.body?.admin_notes ?? req.body?.adminNotes ?? [];

    if (!email || !ALLOWED_EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        error: 'El correo debe pertenecer a @usfq.edu.ec o @estud.usfq.edu.ec.',
        error_en: 'Email must belong to @usfq.edu.ec or @estud.usfq.edu.ec.',
      });
    }

    if (!fullName) {
      return res.status(400).json({
        error: 'El nombre completo es obligatorio.',
        error_en: 'Full name is required.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: 'La contraseña debe tener al menos 6 caracteres.',
        error_en: 'Password must be at least 6 characters long.',
      });
    }

    if (!VALID_ROLES.has(role)) {
      return res.status(400).json({
        error: "Rol inválido. Valores permitidos: 'usuario', 'admin'.",
        error_en: "Invalid role. Allowed values: 'usuario', 'admin'.",
      });
    }

    if (!Array.isArray(rawNotes)) {
      return res.status(400).json({
        error: 'admin_notes debe ser un arreglo de texto.',
        error_en: 'admin_notes must be an array of strings.',
      });
    }
    const adminNotes = rawNotes.map((n) => String(n).trim()).filter(Boolean);

    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

    if (authError || !authData?.user) {
      const status = authError?.message?.toLowerCase().includes('already') ? 409 : 400;
      return res.status(status).json({
        error: authError?.message || 'No se pudo crear el usuario en Auth.',
      });
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({
        id: authData.user.id,
        email,
        full_name: fullName,
        role,
        admin_notes: adminNotes,
        is_active: true,
      })
      .select('*')
      .single();

    if (profileError) {
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
      return res.status(400).json({
        error: profileError.message,
      });
    }

    programarCorreo({ userId: authData.user.id }, (ctx) =>
      plantillas.plantillaBienvenida({ ...ctx, nombre: fullName, correo: email })
    );

    return res.status(201).json({
      user: profile,
      profile,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/users', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({ error: error.message });
    }

    const users = (data || []).map((p) => ({
      ...p,
      isProfessor: isProfessorProfile(p),
      isBlocked: isProfileBlocked(p),
    }));

    return res.json({ users });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/users/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const targetId = req.params.id;
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', targetId)
      .maybeSingle();

    if (fetchError) {
      return res.status(500).json({ error: fetchError.message });
    }
    if (!existing) {
      return res.status(404).json({
        error: 'Usuario no encontrado.',
        error_en: 'User not found.',
      });
    }

    const updates = {};

    if (req.body.admin_notes !== undefined) {
      if (!Array.isArray(req.body.admin_notes)) {
        return res.status(400).json({
          error: 'admin_notes debe ser un arreglo de texto.',
          error_en: 'admin_notes must be an array of strings.',
        });
      }
      updates.admin_notes = req.body.admin_notes.map((n) => String(n).trim()).filter(Boolean);
    }

    if (req.body.blocked_until !== undefined) {
      if (req.body.blocked_until === null || req.body.blocked_until === '') {
        updates.blocked_until = null;
      } else {
        const dt = new Date(req.body.blocked_until);
        if (Number.isNaN(dt.getTime())) {
          return res.status(400).json({
            error: 'Fecha blocked_until inválida.',
            error_en: 'Invalid blocked_until date.',
          });
        }
        updates.blocked_until = dt.toISOString();
      }
    }

    if (req.body.block_reason !== undefined) {
      updates.block_reason = req.body.block_reason === null ? null : String(req.body.block_reason);
    }

    if (req.body.is_active !== undefined) {
      if (typeof req.body.is_active !== 'boolean') {
        return res.status(400).json({
          error: 'is_active debe ser booleano.',
          error_en: 'is_active must be a boolean.',
        });
      }
      updates.is_active = req.body.is_active;
    }

    if (req.body.role !== undefined) {
      const nextRole = String(req.body.role);
      if (!VALID_ROLES.has(nextRole)) {
        return res.status(400).json({
          error: "Rol inválido. Valores permitidos: 'usuario', 'admin'.",
          error_en: "Invalid role. Allowed values: 'usuario', 'admin'.",
        });
      }
      updates.role = nextRole;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        error: 'No se enviaron campos válidos para actualizar.',
        error_en: 'No valid fields provided to update.',
      });
    }

    // Rule D18: At least two active administrators must remain
    const removesAdminCapacity =
      existing.role === 'admin' &&
      existing.is_active &&
      (updates.role === 'usuario' || updates.is_active === false);

    if (removesAdminCapacity) {
      const { count, error: countErr } = await supabaseAdmin
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'admin')
        .eq('is_active', true);

      if (countErr) {
        return res.status(500).json({ error: countErr.message });
      }
      if ((count ?? 0) <= 2) {
        return res.status(400).json({
          error: 'Debe haber al menos dos administradores activos.',
          error_en: 'At least two active administrators are required.',
        });
      }
    }

    const { data: updated, error: updateErr } = await supabaseAdmin
      .from('profiles')
      .update(updates)
      .eq('id', targetId)
      .select('*')
      .single();

    if (updateErr) {
      return res.status(400).json({ error: updateErr.message });
    }

    return res.json({
      user: {
        ...updated,
        isProfessor: isProfessorProfile(updated),
        isBlocked: isProfileBlocked(updated),
      },
      profile: updated,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// Reservations: Validation & Admin Workflow (Rules D3-D9, D13)
// ---------------------------------------------------------------------------

app.post('/api/reservations/validate', requireAuth, async (req, res) => {
  try {
    // Rule D13 / S7: Blocked users cannot create new reservations
    if (isProfileBlocked(req.profile)) {
      return res.status(403).json({
        valid: false,
        error: `Tu perfil está bloqueado hasta ${formatQuitoDisplay(req.profile.blocked_until)}.`,
        error_en: `Your profile is blocked until ${formatQuitoDisplay(req.profile.blocked_until)}.`,
        errors: [
          {
            code: 'USER_BLOCKED',
            message_es: `Tu perfil está bloqueado hasta ${formatQuitoDisplay(req.profile.blocked_until)}.`,
            message_en: `Your profile is blocked until ${formatQuitoDisplay(req.profile.blocked_until)}.`,
          },
        ],
      });
    }

    const { pickup_at, return_at, duration_type, items, exclude_reservation_id } = req.body || {};

    if (!pickup_at || !return_at) {
      return res.status(400).json({
        valid: false,
        error: 'Las fechas pickup_at y return_at son obligatorias.',
        error_en: 'Both pickup_at and return_at are required.',
      });
    }

    const pickupDate = new Date(pickup_at);
    const returnDate = new Date(return_at);
    if (Number.isNaN(pickupDate.getTime()) || Number.isNaN(returnDate.getTime())) {
      return res.status(400).json({
        valid: false,
        error: 'Formato de fecha inválido en pickup_at o return_at.',
        error_en: 'Invalid date format in pickup_at or return_at.',
      });
    }

    if (pickupDate.getTime() < Date.now() - 60_000) {
      return res.status(400).json({
        valid: false,
        error: 'La fecha de retiro no puede estar en el pasado.',
        error_en: 'Pickup time cannot be in the past.',
      });
    }

    if (returnDate <= pickupDate) {
      return res.status(400).json({
        valid: false,
        error: 'La fecha de devolución debe ser posterior al retiro.',
        error_en: 'Return time must be after pickup time.',
      });
    }

    if (duration_type && !VALID_DURATIONS.has(duration_type)) {
      return res.status(400).json({
        valid: false,
        error: "duration_type inválido. Debe ser 'menos_de_un_mes' o 'durante_el_semestre'.",
        error_en: "Invalid duration_type. Must be 'menos_de_un_mes' or 'durante_el_semestre'.",
      });
    }

    const diffDays = (returnDate.getTime() - pickupDate.getTime()) / (24 * 60 * 60 * 1000);
    if (duration_type === 'menos_de_un_mes' && diffDays > 31) {
      return res.status(400).json({
        valid: false,
        error: 'La duración "menos de un mes" no puede superar 31 días.',
        error_en: 'Duration "menos_de_un_mes" cannot exceed 31 days.',
      });
    }
    if (diffDays > 185) {
      return res.status(400).json({
        valid: false,
        error: 'La reserva no puede superar un semestre (185 días).',
        error_en: 'A reservation cannot exceed one semester (185 days).',
      });
    }

    const result = await validateReservationItemsAndConflicts({
      items,
      pickupDate,
      returnDate,
      profile: req.profile,
      excludeReservationId: exclude_reservation_id || null,
    });

    if (result.errors.length > 0) {
      return res.status(result.statusCode).json({
        valid: false,
        error: result.errors[0].message_es,
        error_en: result.errors[0].message_en,
        errors: result.errors,
      });
    }

    return res.json({
      valid: true,
      pickup_at: pickupDate.toISOString(),
      return_at: returnDate.toISOString(),
      assigned_items: result.assignedItems,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/reservations/:id/decision', requireAuth, requireAdmin, async (req, res) => {
  try {
    const reservationId = req.params.id;
    const decision = req.body?.decision ?? req.body?.status;
    const note = req.body?.note ? String(req.body.note).trim() : '';

    if (decision !== 'aprobada' && decision !== 'rechazada') {
      return res.status(400).json({
        error: "Decisión inválida. Debe ser 'aprobada' o 'rechazada'.",
        error_en: "Invalid decision. Must be 'aprobada' or 'rechazada'.",
      });
    }

    const { data: reservation, error: resErr } = await supabaseAdmin
      .from('reservations')
      .select('*, reservation_items(*)')
      .eq('id', reservationId)
      .maybeSingle();

    if (resErr) return res.status(500).json({ error: resErr.message });
    if (!reservation) {
      return res.status(404).json({
        error: 'Reserva no encontrada.',
        error_en: 'Reservation not found.',
      });
    }

    if (reservation.status !== 'en_revision') {
      return res.status(400).json({
        error: `Solo se pueden aprobar o rechazar reservas en estado 'en_revision' (actual: '${reservation.status}').`,
        error_en: `Only 'en_revision' reservations can be approved or rejected (current: '${reservation.status}').`,
      });
    }

    if (decision === 'aprobada') {
      // Allow admin to adjust cart items before approving (D3)
      let itemsToValidate = reservation.reservation_items || [];
      if (Array.isArray(req.body?.items)) {
        if (req.body.items.length === 0) {
          return res.status(400).json({
            error: 'No puedes aprobar una reserva sin ítems.',
            error_en: 'Cannot approve a reservation with no items.',
          });
        }
        itemsToValidate = req.body.items;
      }

      const { data: ownerProfile, error: ownerErr } = await supabaseAdmin
        .from('profiles')
        .select('*')
        .eq('id', reservation.user_id)
        .single();

      if (ownerErr) return res.status(500).json({ error: ownerErr.message });

      const validation = await validateReservationItemsAndConflicts({
        items: itemsToValidate,
        pickupDate: new Date(reservation.pickup_at),
        returnDate: new Date(reservation.return_at),
        profile: ownerProfile,
        excludeReservationId: reservationId,
      });

      if (validation.errors.length > 0) {
        return res.status(validation.statusCode === 200 ? 409 : validation.statusCode).json({
          error: validation.errors[0].message_es,
          error_en: validation.errors[0].message_en,
          errors: validation.errors,
        });
      }

      if (Array.isArray(req.body?.items)) {
        await supabaseAdmin
          .from('reservation_items')
          .delete()
          .eq('reservation_id', reservationId);

        const newRows = validation.assignedItems.map((it) => ({
          reservation_id: reservationId,
          item_type: it.item_type,
          product_id: it.product_id || null,
          asset_id: it.asset_id || null,
          stock_item_id: it.stock_item_id || null,
          kit_id: it.kit_id || null,
          space_id: it.space_id || null,
          quantity: it.quantity || 1,
        }));

        const { error: insertItemsErr } = await supabaseAdmin
          .from('reservation_items')
          .insert(newRows);
        if (insertItemsErr) return res.status(400).json({ error: insertItemsErr.message });
      }
    }

    const { data: updated, error: updateErr } = await supabaseAdmin
      .from('reservations')
      .update({
        status: decision,
        approved_by: req.profile.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', reservationId)
      .select('*, reservation_items(*)')
      .single();

    if (updateErr) return res.status(400).json({ error: updateErr.message });

    const pickupText = formatQuitoDisplay(updated.pickup_at);
    const notification =
      decision === 'aprobada'
        ? await createNotification({
            userId: updated.user_id,
            reservationId: updated.id,
            type: 'reservation_approved',
            titleEs: 'Reserva aprobada',
            bodyEs: `Tu reserva ${updated.code} fue aprobada. Retiro programado: ${pickupText}.`,
            titleEn: 'Reservation approved',
            bodyEn: `Your reservation ${updated.code} has been approved. Scheduled pickup: ${pickupText}.`,
            correo: async (ctx) =>
              plantillas.plantillaCambioEstado({ ...ctx, estado: 'aprobada', ...(await cargarReservaParaCorreo(updated.id)) }),
          })
        : await createNotification({
            userId: updated.user_id,
            reservationId: updated.id,
            type: 'reservation_rejected',
            titleEs: 'Reserva rechazada',
            bodyEs: note
              ? `Tu reserva ${updated.code} fue rechazada. Motivo: ${note}`
              : `Tu reserva ${updated.code} fue rechazada.`,
            titleEn: 'Reservation rejected',
            bodyEn: note
              ? `Your reservation ${updated.code} was rejected. Reason: ${note}`
              : `Your reservation ${updated.code} was rejected.`,
            correo: async (ctx) =>
              plantillas.plantillaCambioEstado({
                ...ctx,
                estado: 'rechazada',
                motivoRechazo: note,
                ...(await cargarReservaParaCorreo(updated.id)),
              }),
          });

    let securityContacts = [];
    if (decision === 'aprobada') {
      const { data: contacts } = await supabaseAdmin
        .from('security_contacts')
        .select('id, name, email')
        .eq('is_active', true);
      securityContacts = contacts || [];
      enviarComprobanteSeguridad(updated.id, securityContacts);
    }

    return res.json({
      reservation: updated,
      notification,
      security_contacts: securityContacts,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/reservations/:id/status', requireAuth, requireAdmin, async (req, res) => {
  try {
    const reservationId = req.params.id;
    const nextStatus = String(req.body?.status || '').trim();

    if (!ALLOWED_STATUS_TRANSITIONS[nextStatus]) {
      return res.status(400).json({
        error: "Estado inválido. Valores permitidos: 'retirada', 'devuelta', 'cancelada'.",
        error_en: "Invalid status. Allowed values: 'retirada', 'devuelta', 'cancelada'.",
      });
    }

    const { data: reservation, error: resErr } = await supabaseAdmin
      .from('reservations')
      .select('*')
      .eq('id', reservationId)
      .maybeSingle();

    if (resErr) return res.status(500).json({ error: resErr.message });
    if (!reservation) {
      return res.status(404).json({
        error: 'Reserva no encontrada.',
        error_en: 'Reservation not found.',
      });
    }

    if (!ALLOWED_STATUS_TRANSITIONS[nextStatus].has(reservation.status)) {
      return res.status(400).json({
        error: `No se puede cambiar de '${reservation.status}' a '${nextStatus}'.`,
        error_en: `Cannot transition from '${reservation.status}' to '${nextStatus}'.`,
      });
    }

    const { data: updated, error: updateErr } = await supabaseAdmin
      .from('reservations')
      .update({
        status: nextStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', reservationId)
      .select('*')
      .single();

    if (updateErr) return res.status(400).json({ error: updateErr.message });

    const returnText = formatQuitoDisplay(updated.return_at);
    const messagesByStatus = {
      retirada: {
        type: 'reservation_picked_up',
        titleEs: 'Equipos retirados',
        bodyEs: `Se registró el retiro de tu reserva ${updated.code}. Devolución programada: ${returnText}.`,
        titleEn: 'Items picked up',
        bodyEn: `Pickup recorded for reservation ${updated.code}. Scheduled return: ${returnText}.`,
      },
      devuelta: {
        type: 'reservation_returned',
        titleEs: 'Devolución registrada',
        bodyEs: `Tu reserva ${updated.code} fue marcada como devuelta.`,
        titleEn: 'Return recorded',
        bodyEn: `Your reservation ${updated.code} has been marked as returned.`,
      },
      cancelada: {
        type: 'reservation_cancelled',
        titleEs: 'Reserva cancelada',
        bodyEs: `Tu reserva ${updated.code} fue cancelada por el administrador.`,
        titleEn: 'Reservation cancelled',
        bodyEn: `Your reservation ${updated.code} was cancelled by the administrator.`,
      },
    };

    const msg = messagesByStatus[nextStatus];
    const correosPorEstado = {
      devuelta: async (ctx) =>
        plantillas.plantillaCambioEstado({ ...ctx, estado: 'devuelta', ...(await cargarReservaParaCorreo(updated.id)) }),
      cancelada: true,
    };
    const notification = await createNotification({
      userId: updated.user_id,
      reservationId: updated.id,
      ...msg,
      correo: correosPorEstado[nextStatus] || null,
    });

    return res.json({
      reservation: updated,
      notification,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// Supporting Authenticated & Admin Endpoints (Catalog Availability, Cancel,
// Notifications, Ratings, Inventory, Reports & Security Contacts)
// ---------------------------------------------------------------------------

app.get('/api/availability', requireAuth, async (req, res) => {
  try {
    const { pickup_at, return_at } = req.query;
    if (!pickup_at || !return_at) {
      return res.status(400).json({
        error: 'Se requieren pickup_at y return_at.',
        error_en: 'pickup_at and return_at are required.',
      });
    }
    const pickupDate = new Date(String(pickup_at));
    const returnDate = new Date(String(return_at));
    if (Number.isNaN(pickupDate.getTime()) || Number.isNaN(returnDate.getTime()) || returnDate <= pickupDate) {
      return res.status(400).json({
        error: 'Rango de fechas inválido.',
        error_en: 'Invalid date range.',
      });
    }

    const conflicts = await fetchConflictingReservations(pickupDate, returnDate);
    const unavailableAssetIds = new Set();
    const unavailableSpaceIds = new Set();
    const reservedStockById = {};
    const reservedKitsById = {};

    for (const r of conflicts) {
      for (const ri of r.reservation_items || []) {
        if (ri.item_type === 'asset' && ri.asset_id) {
          unavailableAssetIds.add(Number(ri.asset_id));
        } else if (ri.item_type === 'space' && ri.space_id) {
          unavailableSpaceIds.add(Number(ri.space_id));
        } else if (ri.item_type === 'stock' && ri.stock_item_id) {
          const k = String(ri.stock_item_id);
          reservedStockById[k] = (reservedStockById[k] || 0) + (ri.quantity || 1);
        } else if (ri.item_type === 'kit' && ri.kit_id) {
          const k = String(ri.kit_id);
          reservedKitsById[k] = (reservedKitsById[k] || 0) + (ri.quantity || 1);
        }
      }
    }

    return res.json({
      unavailableAssetIds: Array.from(unavailableAssetIds),
      unavailableSpaceIds: Array.from(unavailableSpaceIds),
      reservedStockById,
      reservedKitsById,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/reservations/:id/submitted', requireAuth, async (req, res) => {
  try {
    const { data: reservation, error } = await supabaseAdmin
      .from('reservations')
      .select('id, code, user_id')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) return res.status(500).json({ error: error.message });
    if (!reservation || reservation.user_id !== req.profile.id) {
      return res.status(404).json({ error: 'Reserva no encontrada.' });
    }

    const idiomaPedido = IDIOMAS_CORREO.has(req.body?.idioma) ? req.body.idioma : null;
    const notification = await createNotification({
      userId: req.profile.id,
      reservationId: reservation.id,
      correo: async (ctx) => {
        if (idiomaPedido) await guardarIdiomaUsuario(req.profile.id, idiomaPedido);
        return plantillas.plantillaSolicitudRecibida({
          ...ctx,
          idioma: idiomaPedido || ctx.idioma,
          ...(await cargarReservaParaCorreo(reservation.id)),
        });
      },
      type: 'reservation_submitted',
      titleEs: 'Solicitud recibida',
      bodyEs: `Tu solicitud ${reservation.code} está en revisión. Te avisaremos cuando el administrador la apruebe.`,
      titleEn: 'Request received',
      bodyEn: `Your request ${reservation.code} is under review. We will notify you once the administrator approves it.`,
    });

    return res.json({ notification });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/reservations/:id/cancel', requireAuth, async (req, res) => {
  try {
    const { data: reservation, error: fetchErr } = await supabaseAdmin
      .from('reservations')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (fetchErr) return res.status(500).json({ error: fetchErr.message });
    if (!reservation || reservation.user_id !== req.profile.id) {
      return res.status(404).json({
        error: 'Reserva no encontrada.',
        error_en: 'Reservation not found.',
      });
    }

    if (reservation.status !== 'en_revision' && reservation.status !== 'aprobada') {
      return res.status(400).json({
        error: 'Solo puedes cancelar reservas en revisión o aprobadas.',
        error_en: 'You can only cancel reservations that are under review or approved.',
      });
    }

    // Rule D9: Student can cancel up to 1 hour before pickup
    const oneHourMs = 60 * 60 * 1000;
    if (new Date(reservation.pickup_at).getTime() - Date.now() < oneHourMs) {
      return res.status(400).json({
        error: 'Solo puedes cancelar hasta 1 hora antes de la hora de retiro.',
        error_en: 'You can only cancel up to 1 hour before the scheduled pickup time.',
      });
    }

    const { data: updated, error: updateErr } = await supabaseAdmin
      .from('reservations')
      .update({ status: 'cancelada', updated_at: new Date().toISOString() })
      .eq('id', reservation.id)
      .select('*')
      .single();

    if (updateErr) return res.status(400).json({ error: updateErr.message });

    const notification = await createNotification({
      userId: req.profile.id,
      reservationId: updated.id,
      type: 'reservation_cancelled_by_user',
      titleEs: 'Reserva cancelada',
      bodyEs: `Cancelaste tu reserva ${updated.code} correctamente.`,
      titleEn: 'Reservation cancelled',
      bodyEn: `You cancelled your reservation ${updated.code}.`,
    });

    return res.json({ reservation: updated, notification });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/notifications/read-all', requireAuth, async (req, res) => {
  try {
    const { error } = await supabaseAdmin
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', req.profile.id)
      .eq('is_read', false);

    if (error) return res.status(500).json({ error: error.message });
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/notifications/:id/read', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('notifications')
      .update({ is_read: true })
      .eq('id', req.params.id)
      .eq('user_id', req.profile.id)
      .select('*')
      .maybeSingle();

    if (error) return res.status(500).json({ error: error.message });
    return res.json({ notification: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/ratings', requireAuth, async (req, res) => {
  try {
    // Solo existen calificaciones del administrador al usuario (target_type = 'user'); las antiguas del
    // estudiante a la bodega ('service') quedan en la tabla pero ya no se sirven.
    // Admin: todas. Usuario: las que recibió en sus reservas.
    const isAdmin = req.profile.role === 'admin';
    let query = supabaseAdmin
      .from('ratings')
      .select(isAdmin ? '*' : '*, reservations!inner(user_id)')
      .eq('target_type', 'user')
      .order('created_at', { ascending: false });
    if (!isAdmin) {
      query = query.eq('reservations.user_id', req.profile.id);
    }
    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });
    return res.json({ ratings: data || [] });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Motivos de una nota menor a 5 (mismas claves que el check de ratings.motivo y que translations.ts).
const MOTIVOS_CALIFICACION = new Set([
  'entrega_tardia',
  'equipo_sucio',
  'accesorios_incompletos',
  'dano_fisico',
  'otro',
]);

function nombreItemReserva(item) {
  return (
    item.assets?.name ||
    item.products?.name ||
    item.stock_items?.name ||
    item.kits?.name ||
    item.spaces?.name ||
    item.item_type
  );
}

// Solo el administrador califica al usuario tras la devolución. Una nota de 1 a 4 exige los ítems
// afectados de esa reserva y un motivo; 5 se guarda directo. Las columnas items_afectados y motivo
// vienen de supabase/migracion_calificaciones_incidencias.sql: una nota de 5 no las usa, así que
// sigue funcionando aunque la migración aún no esté aplicada.
app.post('/api/ratings', requireAuth, async (req, res) => {
  try {
    const { reservation_id, target_type, score, comment, motivo, items_afectados } = req.body || {};
    const numScore = Number(score);
    const observacion = comment ? String(comment).trim() : '';

    if (req.profile.role !== 'admin' || (target_type !== undefined && target_type !== 'user')) {
      return res.status(403).json({
        error: 'Solo el administrador puede registrar calificaciones, y solo de usuarios.',
        error_en: 'Only administrators can submit ratings, and only for users.',
      });
    }
    if (!reservation_id) {
      return res.status(400).json({
        error: 'reservation_id es obligatorio.',
        error_en: 'reservation_id is required.',
      });
    }
    if (!Number.isInteger(numScore) || numScore < 1 || numScore > 5) {
      return res.status(400).json({
        error: 'La calificación debe ser un número entero entre 1 y 5.',
        error_en: 'Score must be an integer between 1 and 5.',
      });
    }

    const { data: reservation, error: resErr } = await supabaseAdmin
      .from('reservations')
      .select('id, user_id, status, reservation_items (*)')
      .eq('id', reservation_id)
      .maybeSingle();

    if (resErr) return res.status(500).json({ error: resErr.message });
    if (!reservation) {
      return res.status(404).json({ error: 'Reserva no encontrada.', error_en: 'Reservation not found.' });
    }

    const { data: existing, error: existErr } = await supabaseAdmin
      .from('ratings')
      .select('id')
      .eq('reservation_id', reservation_id)
      .eq('target_type', 'user')
      .limit(1);
    if (existErr) return res.status(500).json({ error: existErr.message });
    if (existing && existing.length > 0) {
      return res.status(409).json({
        error: 'Esta reserva ya tiene una calificación.',
        error_en: 'This reservation already has a rating.',
      });
    }

    const fila = {
      reservation_id,
      rater_id: req.profile.id,
      target_type: 'user',
      score: numScore,
      comment: observacion || null,
    };

    if (numScore < 5) {
      if (!MOTIVOS_CALIFICACION.has(motivo)) {
        return res.status(400).json({
          error: 'Una calificación menor a 5 necesita un motivo.',
          error_en: 'A rating below 5 needs a reason.',
        });
      }
      if (motivo === 'otro' && !observacion) {
        return res.status(400).json({
          error: 'Con el motivo «Otro», describe lo ocurrido en la observación.',
          error_en: 'With the reason "Other", describe what happened in the note.',
        });
      }
      const ids = Array.isArray(items_afectados) ? [...new Set(items_afectados.map(Number))] : [];
      const [conNombres] = await adjuntarNombresItems([reservation]);
      const porId = new Map((conNombres.reservation_items || []).map((i) => [i.id, i]));
      if (ids.length === 0 || ids.some((id) => !porId.has(id))) {
        return res.status(400).json({
          error: 'Una calificación menor a 5 necesita al menos un ítem afectado de esta reserva.',
          error_en: 'A rating below 5 needs at least one affected item from this reservation.',
        });
      }
      fila.motivo = motivo;
      // El nombre se copia: el registro no cambia si el catálogo se recarga después.
      fila.items_afectados = ids.map((id) => ({ id, nombre: nombreItemReserva(porId.get(id)) }));
    }

    const { data: rating, error: insErr } = await supabaseAdmin
      .from('ratings')
      .insert(fila)
      .select('*')
      .single();

    if (insErr) {
      const faltaMigracion =
        insErr.code === 'PGRST204' || /items_afectados|motivo/.test(insErr.message || '');
      if (faltaMigracion) {
        return res.status(503).json({
          error:
            'Falta aplicar supabase/migracion_calificaciones_incidencias.sql para guardar notas menores a 5.',
          error_en:
            'Apply supabase/migracion_calificaciones_incidencias.sql to save ratings below 5.',
        });
      }
      return res.status(400).json({ error: insErr.message });
    }

    programarCorreo({ userId: reservation.user_id }, async (ctx) =>
      plantillas.plantillaCambioEstado({
        ...ctx,
        estado: 'calificada',
        estrellas: numScore,
        motivoCalificacion: fila.motivo,
        observacion: observacion,
        itemsAfectados: (fila.items_afectados || []).map((i) => i.nombre),
        ...(await cargarReservaParaCorreo(reservation.id)),
      })
    );
    return res.status(201).json({ rating });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Nombres de los ítems de reserva sin depender de las claves foráneas de reservation_items: el seed del
// catálogo (supabase/seed.example.sql, o el catálogo privado) recrea products, assets, stock_items y kits con
// `drop table … cascade`, lo que borra esas claves, y los embeds de PostgREST (`products:product_id(…)`)
// fallan entonces con PGRST200. Una consulta por tabla con `id in (…)` da el mismo resultado con o sin claves.
// Misma lógica que client/src/lib/itemsReserva.ts.
const RELACIONES_ITEM = [
  ['product_id', 'products', 'id, name'],
  ['asset_id', 'assets', 'id, name, serial_number'],
  ['stock_item_id', 'stock_items', 'id, name'],
  ['kit_id', 'kits', 'id, name'],
  ['space_id', 'spaces', 'id, name'],
];

async function adjuntarNombresItems(reservas) {
  const items = reservas.flatMap((r) => r.reservation_items || []);
  if (items.length === 0) return reservas;
  const mapas = {};
  await Promise.all(
    RELACIONES_ITEM.map(async ([columna, tabla, campos]) => {
      const ids = [...new Set(items.map((i) => i[columna]).filter((v) => v != null))];
      mapas[tabla] = new Map();
      if (ids.length === 0) return;
      const { data, error } = await supabaseAdmin.from(tabla).select(campos).in('id', ids);
      if (error) throw error;
      for (const fila of data || []) mapas[tabla].set(fila.id, fila);
    })
  );
  return reservas.map((r) => ({
    ...r,
    reservation_items: (r.reservation_items || []).map((i) => {
      const completo = { ...i };
      for (const [columna, tabla] of RELACIONES_ITEM) completo[tabla] = i[columna] != null ? mapas[tabla].get(i[columna]) ?? null : null;
      return completo;
    }),
  }));
}

app.get('/api/admin/reservations', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('reservations')
      .select(`
        *,
        profiles:user_id (id, full_name, email, admin_notes, blocked_until),
        reservation_items (*)
      `)
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    return res.json({ reservations: await adjuntarNombresItems(data || []) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

const VALID_INVENTORY_STATUSES = new Set([
  'disponible',
  'no_disponible',
  'mantenimiento',
  'danado',
  'extraviado',
]);

app.patch('/api/admin/assets/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const assetId = req.params.id;
    const updates = {};
    if (req.body.status !== undefined) {
      if (!VALID_INVENTORY_STATUSES.has(req.body.status)) {
        return res.status(400).json({ error: 'Estado de equipo inválido.' });
      }
      updates.status = req.body.status;
    }
    if (req.body.maintenance_note !== undefined) {
      updates.maintenance_note =
        req.body.maintenance_note === null ? null : String(req.body.maintenance_note);
    }
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'Sin cambios que aplicar.' });
    }

    const { data: updated, error } = await supabaseAdmin
      .from('assets')
      .update(updates)
      .eq('id', assetId)
      .select('*')
      .single();

    if (error) return res.status(400).json({ error: error.message });

    // Rule D21 / P6: Notify last user & admin if asset is marked 'danado'
    if (updates.status === 'danado') {
      const { data: lastItem } = await supabaseAdmin
        .from('reservation_items')
        .select('reservation_id, reservations(id, code, user_id)')
        .eq('asset_id', assetId)
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (lastItem?.reservations?.user_id) {
        await createNotification({
          userId: lastItem.reservations.user_id,
          reservationId: lastItem.reservations.id,
          type: 'equipment_damaged',
          correo: true,
          titleEs: 'Aviso de equipo dañado',
          bodyEs: `El equipo "${updated.name}" de tu reserva ${lastItem.reservations.code} fue reportado como dañado. Comunícate con administración.`,
          titleEn: 'Damaged equipment notice',
          bodyEn: `Equipment "${updated.name}" from your reservation ${lastItem.reservations.code} was reported as damaged. Please contact administration.`,
        });
      }
    }

    return res.json({ asset: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch('/api/admin/spaces/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const spaceId = req.params.id;
    const updates = {};
    if (req.body.status !== undefined) {
      if (!VALID_INVENTORY_STATUSES.has(req.body.status)) {
        return res.status(400).json({ error: 'Estado de espacio inválido.' });
      }
      updates.status = req.body.status;
    }
    if (req.body.maintenance_note !== undefined) {
      updates.maintenance_note =
        req.body.maintenance_note === null ? null : String(req.body.maintenance_note);
    }
    if (req.body.custom_schedule !== undefined) {
      updates.custom_schedule = req.body.custom_schedule;
    }
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'Sin cambios que aplicar.' });
    }

    const { data: updated, error } = await supabaseAdmin
      .from('spaces')
      .update(updates)
      .eq('id', spaceId)
      .select('*')
      .single();

    if (error) return res.status(400).json({ error: error.message });
    return res.json({ space: updated });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/security-contacts', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('security_contacts')
      .select('*')
      .order('id', { ascending: true });
    if (error) return res.status(500).json({ error: error.message });
    return res.json({ contacts: data || [] });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/security-contacts', requireAuth, requireAdmin, async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!name || !email) {
      return res.status(400).json({ error: 'Nombre y correo son obligatorios.' });
    }
    const { data, error } = await supabaseAdmin
      .from('security_contacts')
      .insert({ name, email, is_active: true })
      .select('*')
      .single();
    if (error) return res.status(400).json({ error: error.message });
    return res.status(201).json({ contact: data });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/security-contacts/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { error } = await supabaseAdmin
      .from('security_contacts')
      .delete()
      .eq('id', req.params.id);
    if (error) return res.status(400).json({ error: error.message });
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// Cron Job: Every minute (Rules D8, D13)
// ---------------------------------------------------------------------------

let isCronRunning = false;

async function runReservationLifecycleCron() {
  if (isCronRunning) return;
  isCronRunning = true;

  try {
    const now = new Date();
    const nowIso = now.toISOString();
    const fifteenMinAgoIso = new Date(now.getTime() - PICKUP_WARNING_MS).toISOString();
    const thirtyMinAgoIso = new Date(now.getTime() - PICKUP_EXPIRE_MS).toISOString();

    // 1. 30-minute auto-expiration for unpicked approved reservations
    const { data: toExpire, error: expireQueryErr } = await supabaseAdmin
      .from('reservations')
      .select('id, code, user_id')
      .eq('status', 'aprobada')
      .lte('pickup_at', thirtyMinAgoIso);

    if (expireQueryErr) {
      console.error('[cron] Error querying reservations to expire:', expireQueryErr.message);
    } else {
      for (const r of toExpire || []) {
        const { data: expiredRow, error: expireUpdateErr } = await supabaseAdmin
          .from('reservations')
          .update({ status: 'vencida', updated_at: nowIso })
          .eq('id', r.id)
          .eq('status', 'aprobada')
          .select('id')
          .maybeSingle();

        if (!expireUpdateErr && expiredRow) {
          await createNotification({
            userId: r.user_id,
            reservationId: r.id,
            type: 'reservation_expired',
            correo: true,
            titleEs: 'Reserva vencida por no retiro',
            bodyEs: `Tu reserva ${r.code} venció automáticamente tras pasar 30 minutos desde la hora de retiro sin ser retirada.`,
            titleEn: 'Reservation expired (no-show)',
            bodyEn: `Your reservation ${r.code} expired automatically 30 minutes after the scheduled pickup time without pickup.`,
          });
        }
      }
    }

    // 2. 15-minute warning for approved reservations not yet picked up
    const { data: toWarn, error: warnQueryErr } = await supabaseAdmin
      .from('reservations')
      .select('id, code, user_id')
      .eq('status', 'aprobada')
      .is('pickup_warned_at', null)
      .lte('pickup_at', fifteenMinAgoIso)
      .gt('pickup_at', thirtyMinAgoIso);

    if (warnQueryErr) {
      console.error('[cron] Error querying reservations to warn:', warnQueryErr.message);
    } else {
      for (const r of toWarn || []) {
        const { data: warnedRow, error: warnUpdateErr } = await supabaseAdmin
          .from('reservations')
          .update({ pickup_warned_at: nowIso, updated_at: nowIso })
          .eq('id', r.id)
          .eq('status', 'aprobada')
          .is('pickup_warned_at', null)
          .select('id')
          .maybeSingle();

        if (!warnUpdateErr && warnedRow) {
          await createNotification({
            userId: r.user_id,
            reservationId: r.id,
            type: 'pickup_warning_15m',
            correo: true,
            titleEs: 'Aviso de retiro (15 min)',
            bodyEs: `Han pasado 15 minutos desde la hora de retiro de tu reserva ${r.code}. Si no la retiras en los próximos 15 minutos, se cancelará automáticamente.`,
            titleEn: 'Pickup reminder (15 min)',
            bodyEn: `15 minutes have passed since the pickup time for reservation ${r.code}. If not picked up within the next 15 minutes, it will expire automatically.`,
          });
        }
      }
    }

    // 3. Late return detection on 'retirada' reservations past return_at -> 'devolucion_tardia' + 14-day block
    const { data: lateReturns, error: lateQueryErr } = await supabaseAdmin
      .from('reservations')
      .select('id, code, user_id')
      .eq('status', 'retirada')
      .lt('return_at', nowIso);

    if (lateQueryErr) {
      console.error('[cron] Error querying late returns:', lateQueryErr.message);
    } else {
      const blockUntilDate = new Date(now.getTime() + LATE_BLOCK_DAYS * 24 * 60 * 60 * 1000);
      const blockUntilIso = blockUntilDate.toISOString();

      for (const r of lateReturns || []) {
        const { data: lateRow, error: lateUpdateErr } = await supabaseAdmin
          .from('reservations')
          .update({ status: 'devolucion_tardia', updated_at: nowIso })
          .eq('id', r.id)
          .eq('status', 'retirada')
          .select('id')
          .maybeSingle();

        if (!lateUpdateErr && lateRow) {
          const { data: userProfile } = await supabaseAdmin
            .from('profiles')
            .select('blocked_until')
            .eq('id', r.user_id)
            .maybeSingle();

          const currentBlocked = userProfile?.blocked_until
            ? new Date(userProfile.blocked_until)
            : null;
          const nextBlockedIso =
            currentBlocked && currentBlocked > blockUntilDate
              ? currentBlocked.toISOString()
              : blockUntilIso;

          await supabaseAdmin
            .from('profiles')
            .update({
              blocked_until: nextBlockedIso,
              block_reason:
                'Devolución tardía (bloqueo automático de 14 días) / Late return (automatic 14-day block)',
            })
            .eq('id', r.user_id);

          await createNotification({
            userId: r.user_id,
            reservationId: r.id,
            type: 'late_return_block',
            correo: true,
            titleEs: 'Devolución tardía — Perfil bloqueado 14 días',
            bodyEs: `Tu reserva ${r.code} superó la hora de devolución. Tu perfil quedó bloqueado por 14 días para nuevas reservas.`,
            titleEn: 'Late return — Profile blocked for 14 days',
            bodyEn: `Your reservation ${r.code} passed its return time. Your profile has been blocked for 14 days from making new reservations.`,
          });
        }
      }
    }
  } catch (err) {
    console.error('[cron] Unexpected error:', err.message);
  } finally {
    isCronRunning = false;
  }
}


// Recordatorio mensual a los admins de los equipos en mantenimiento (D15).
async function enviarRecordatorioMantenimiento() {
  if (!avisarSiDesactivado()) return;
  try {
    const { data: equipos, error } = await supabaseAdmin
      .from('assets')
      .select('name, serial_number, maintenance_note')
      .eq('status', 'mantenimiento')
      .order('name');
    if (error) throw error;
    if (!equipos?.length) return;

    const { data: admins, error: adminsErr } = await supabaseAdmin
      .from('profiles')
      .select('email')
      .eq('role', 'admin')
      .eq('is_active', true);
    if (adminsErr) throw adminsErr;

    const mensaje = plantillas.plantillaRecordatorioMantenimiento({
      items: equipos.map((e) => ({ nombre: e.name, serie: e.serial_number, nota: e.maintenance_note })),
      urlApp: APP_URL,
    });
    for (const admin of admins || []) {
      await enviarCorreo({ para: admin.email, asunto: mensaje.asunto, html: mensaje.html, texto: mensaje.texto });
    }
  } catch (err) {
    console.error('[correo] Recordatorio de mantenimiento:', err.message);
  }
}


// ---------------------------------------------------------------------------
// Start Server
// ---------------------------------------------------------------------------

// Solo al ejecutarse directamente (npm start / npm run dev). Las pruebas importan `app` sin abrir el puerto
// ni programar las tareas.
if (require.main === module) {
  cron.schedule('* * * * *', runReservationLifecycleCron, { timezone: QUITO_TZ });
  // Recordatorio de mantenimiento: día 1 de cada mes, 08:00 de Quito (D15).
  cron.schedule('0 8 1 * *', enviarRecordatorioMantenimiento, { timezone: QUITO_TZ });

  app.listen(PORT, () => {
    console.log(`Reservas USFQ backend listening on http://localhost:${PORT}`);
    if (avisarSiDesactivado()) console.log('[correo] Envío por SMTP activado.');
  });
}

module.exports = { app, enviarRecordatorioMantenimiento, runReservationLifecycleCron };

