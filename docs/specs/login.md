# Spec — Inicio de sesión (`LoginView`)

**Archivos:** `client/src/components/LoginView.tsx`, `VidrioLogin.tsx`, `App.tsx`, `lib/supabase.js`
**Historias:** HU-01 · **PRD:** D18, S10

## Comportamiento
- El formulario tiene correo, contraseña, «Iniciar sesión» y «¿Olvidaste tu contraseña?». No hay registro abierto: las cuentas las crea el admin (D18).
- El inicio de sesión llama a `supabase.auth.signInWithPassword({ email, password })`. La sesión se guarda (`persistSession`, `autoRefreshToken`) y `App.tsx` escucha `onAuthStateChange`.
- Al entrar, `App.tsx` pide el perfil a `GET /api/me` (rol, nota «Profesor», bloqueo). Si el rol es `admin` muestra `AdminDashboard`; si no, `StudentDashboard`.
- La recuperación llama a `supabase.auth.resetPasswordForEmail(email)`; Supabase envía el correo de restablecimiento.
- El dominio institucional (`@usfq.edu.ec`, `@estud.usfq.edu.ec`) se valida en el login antes de llamar a Supabase (`loginErrorDomain`) y en el servidor al crear la cuenta (`ALLOWED_EMAIL_REGEX`).

## Estados
| Estado | Qué ve el usuario |
|---|---|
| Cargando | Botón y campos deshabilitados mientras responde Supabase |
| Error | Mensaje en el idioma activo: campos vacíos (`loginErrorEmpty`), dominio no institucional (`loginErrorDomain`), credenciales incorrectas (`loginErrorInvalid`) |
| Éxito | Redirección al panel según el rol |

## Diseño
- Tarjeta de vidrio (`VidrioLogin`) sobre el fondo animado, con el logotipo de siglas de Bodega COCOA/USFQ.
- Selector ES/EN visible antes de iniciar sesión.
