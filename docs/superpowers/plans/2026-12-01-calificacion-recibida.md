# Calificación recibida visible — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que el usuario vea la calificación (puntuación y comentario) que el admin le dio en cada reserva, y que el admin vea la calificación del servicio que dejó el usuario.

**Architecture:** El backend ya guarda ambas calificaciones en `ratings`. Solo falta (1) que `GET /api/ratings` le devuelva al usuario también las calificaciones hechas sobre sus reservas, y (2) mostrar en cada tarjeta la calificación recibida mediante un componente pequeño que comparten "Mis reservas" (usuario) y "Entregas" (admin).

**Tech Stack:** Express + `@supabase/supabase-js` (server), React 19 + TypeScript + Vite (client), `lucide-react` para iconos.

**Spec:** Ticket del 2026-12-01 + `docs/prd/prd.md` (punto 17, D19, S5). Decisiones del cliente para este ticket:
- La calificación recibida se ve **de inmediato** en cuanto la otra parte califica (no hace falta haber calificado primero).
- Se muestra **puntuación y comentario**.

## Global Constraints

- Bilingüe (D22): todo texto nuevo va en `client/src/i18n/translations.ts`, en `es` y `en`; nada quemado en componentes.
- Estilos solo con clases existentes de `client/src/styles/app.css` y tokens de `tokens.css`; ningún color hex nuevo.
- Cada estado se comunica con icono + texto, nunca solo con color (DESIGN.md, principio 3).
- Máximo un botón primario por pantalla: lo nuevo es solo lectura, sin botones.
- El usuario nunca debe ver calificaciones de reservas ajenas.
- El proyecto no tiene test runner (ni en `client/` ni en `server/`). No se agrega uno para este ticket: la verificación es `tsc -b`, `eslint` y el escenario manual de cada tarea.

## Review Focus

1. **Fuga de datos:** el usuario A no debe recibir calificaciones de reservas del usuario B → verificado en el escenario manual de la Task 1 (paso 3).
2. **Calificación sin comentario** (`comment: null`): solo se muestra la puntuación, sin comillas vacías ni la etiqueta "null" → escenario manual de la Task 2.
3. **Reserva en `devolucion_tardia`:** el usuario puede calificar el servicio, pero el admin solo califica en `devuelta`. La tarjeta debe mostrar lo que exista, sin depender del estado → la Task 2 no filtra por estado.
4. **Sin calificación aún:** no aparece nada (ni bloque vacío, ni "0/5") → escenario manual de la Task 2.
5. **Sin tiempo real:** la calificación nueva aparece al recargar la vista (la app carga `ratings` al montar). Eso es aceptable para "inmediato"; no se agregan suscripciones → escenario manual de la Task 2 (el admin recarga).

---

### Task 1: Backend: el usuario recibe las calificaciones de sus reservas

**Files:**
- Modify: `server/index.js` (handler `app.get('/api/ratings', ...)`, ~línea 1443)

**Interfaces:**
- Produces: `GET /api/ratings` → `{ ratings: RatingItem[] }`.
  - Admin: sin cambios (todas las calificaciones).
  - Usuario: todas las calificaciones cuyo `reservation_id` pertenece a una reserva suya. Eso incluye las que él dio (`target_type 'service'`, que el `POST` ya restringe a reservas propias) y las que el admin le dio (`target_type 'user'`).
  - La forma de cada `RatingItem` no cambia. Se tolera un campo extra embebido `reservations: { user_id }`.

- [ ] **Step 1: Cambiar la rama de usuario del handler**

Reemplaza `query.eq('rater_id', req.profile.id)` por un filtro sobre la reserva embebida:
`supabaseAdmin.from('ratings').select('*, reservations!inner(user_id)').eq('reservations.user_id', req.profile.id)`, manteniendo `.order('created_at', { ascending: false })`. La rama admin sigue con `select('*')`.

- [ ] **Step 2: Arrancar el servidor**

Run: `cd server && npm run dev`
Expected: `Reservas USFQ backend listening on http://localhost:3001` sin errores.

- [ ] **Step 3: Escenario manual (fuga y alcance)**

Con dos usuarios A y B, cada uno con una reserva `devuelta` calificada por el admin, entra como A y revisa en DevTools → Network la respuesta de `/api/ratings`.
Expected: aparecen la calificación `user` de la reserva de A y la `service` de A, si existe. No aparece nada de la reserva de B.

- [ ] **Step 4: Commit**

```bash
git add server/index.js
git commit -m "feat: devolver al usuario las calificaciones de sus reservas"
```

---

### Task 2: Frontend: mostrar la calificación recibida al usuario y al admin

**Files:**
- Create: `client/src/components/ReceivedRating.tsx`
- Modify: `client/src/i18n/translations.ts` (bloque `// Rating modal`, en `es` ~línea 112 y en `en` ~línea 289)
- Modify: `client/src/components/MyReservationsView.tsx` (~línea 82 y la fila de acciones ~línea 162)
- Modify: `client/src/components/AdminDashboard.tsx` (pestaña `deliveries`, ~línea 655 y la fila ~línea 726)

**Interfaces:**
- Consumes: `GET /api/ratings` de la Task 1. El tipo `RatingItem` de `client/src/types/index.ts` no cambia.
- Produces: `export function ReceivedRating({ label, rating }: { label: string; rating: RatingItem })`. Muestra `Star` (lucide, `aria-hidden`) + `label` y, si `rating.comment` no está vacío, el comentario debajo en `helper-text`.
- Claves i18n nuevas (el texto es exacto):
  - `receivedUserRating`: es `'Calificación que recibiste: {score}/5'`, en `'Rating you received: {score}/5'`
  - `receivedServiceRating`: es `'Calificación del servicio: {score}/5'`, en `'Service rating: {score}/5'`

- [ ] **Step 1: Agregar las dos claves en `es` y `en`**

Si alguna de las dos falta en un idioma, `tsc -b` falla, porque `translations` se tipa por el objeto `es`.

- [ ] **Step 2: Crear `ReceivedRating.tsx`**

Envolver en un `<div className="stack-sm">`. El comentario va entre comillas tipográficas «…» y solo si `rating.comment?.trim()` tiene contenido.

- [ ] **Step 3: Usuario: `MyReservationsView`**

Junto a `myRating`, calcula `receivedRating = ratings.find((r) => r.reservation_id === res.id && r.target_type === 'user')`. Después de la fila de acciones, renderiza `{receivedRating && <ReceivedRating label={formatT(t.receivedUserRating, { score: receivedRating.score })} rating={receivedRating} />}`. No condiciones por `res.status`.

- [ ] **Step 4: Admin: pestaña "Entregas" en `AdminDashboard`**

Junto a `adminRating`, calcula `serviceRating` con `target_type === 'service'` y renderízalo igual con `t.receivedServiceRating`, debajo de la fila de acciones.

- [ ] **Step 5: Verificar tipos y lint de los archivos tocados**

Run: `cd client && npx tsc -b && npx eslint src/components/ReceivedRating.tsx src/components/MyReservationsView.tsx`
Expected: `tsc` sin salida y `eslint` sin errores. En `AdminDashboard.tsx` ya hay errores de lint previos a este ticket; no se agregan nuevos.

- [ ] **Step 6: Escenario manual**

Toma una reserva `devuelta`. El admin la califica con 4 y el comentario "Equipo en buen estado"; el usuario califica el servicio con 5 y sin comentario.
- Usuario, en "Mis reservas": ve ★ "Calificación que recibiste: 4/5" y «Equipo en buen estado».
- Admin, en "Entregas" (recarga): ve ★ "Calificación del servicio: 5/5", sin línea de comentario.
- En una reserva sin calificaciones no aparece ningún bloque.
- Con el idioma en inglés aparecen los textos `en`.
- A 360 px de ancho, el comentario se ajusta sin scroll horizontal.

- [ ] **Step 7: Commit**

```bash
git add client/src/components/ReceivedRating.tsx client/src/i18n/translations.ts client/src/components/MyReservationsView.tsx client/src/components/AdminDashboard.tsx
git commit -m "feat: mostrar la calificación recibida a usuario y admin"
```
