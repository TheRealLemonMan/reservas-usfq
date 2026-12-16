import type { InventoryStatus, Language, ReservationStatus } from '../types';

export const translations = {
  es: {
    brandLogoAlt: 'USFQ - Bodega COCOA',
    brandSubtitle: 'Préstamo de equipos y espacios · COCOA',
    langLabel: 'EN',
    logout: 'Cerrar sesión',
    loading: 'Cargando…',
    sending: 'Enviando…',
    back: 'Volver',
    close: 'Cerrar',
    confirm: 'Confirmar',
    cancel: 'Cancelar',
    save: 'Guardar',
    searchPlaceholder: 'Buscar equipos, kits o espacios…',
    allCategories: 'Todas las categorías',
    // Login
    loginTitle: 'Inicia sesión con tu cuenta institucional',
    loginSubtitle:
      'Las cuentas las crea únicamente el administrador de la facultad. Usa tu correo @usfq.edu.ec o @estud.usfq.edu.ec.',
    emailLabel: 'Correo institucional (obligatorio)',
    emailPlaceholder: 'usuario@estud.usfq.edu.ec',
    passwordLabel: 'Contraseña (obligatorio)',
    passwordPlaceholder: 'Tu contraseña',
    loginButton: 'Iniciar sesión',
    forgotPasswordLink: '¿Olvidaste tu contraseña?',
    resetTitle: 'Restablecer contraseña',
    resetSubtitle: 'Te enviaremos un enlace a tu correo institucional para crear una nueva contraseña.',
    resetButton: 'Enviar enlace de recuperación',
    resetSent: 'Si tu correo existe en el sistema, recibirás un enlace para restablecer tu contraseña.',
    loginErrorEmpty: 'Ingresa tu correo institucional y tu contraseña.',
    loginErrorDomain: 'Usa tu correo institucional (@usfq.edu.ec o @estud.usfq.edu.ec).',
    // Navigation & Roles
    navCatalog: 'Catálogo',
    navMyReservations: 'Mis reservas',
    navAdminInbox: 'Solicitudes',
    navAdminDeliveries: 'Entregas y devoluciones',
    navAdminInventory: 'Inventario',
    navAdminUsers: 'Usuarios',
    navAdminReports: 'Reportes',
    roleAdmin: 'Administrador',
    roleProfessor: 'Profesor',
    roleStudent: 'Estudiante',
    blockedBannerTitle: 'Tu perfil tiene un bloqueo activo',
    blockedBannerBody: 'No puedes crear nuevas reservas hasta',
    // Date-first selector
    scheduleTitle: 'Fecha y horario',
    scheduleHint:
      'Lunes a viernes, de 8:00 a 17:20 (hora de Quito).',
    pickupDate: 'Fecha de retiro (obligatorio)',
    pickupTime: 'Hora de retiro (obligatorio)',
    returnDate: 'Fecha de devolución (obligatorio)',
    returnTime: 'Hora de devolución (obligatorio)',
    durationLabel: 'Duración de la reserva (obligatorio)',
    durationLessMonth: 'Menos de un mes',
    durationSemester: 'Durante el semestre',
    scheduleInvalidWeekend: 'Solo se permiten retiros y devoluciones de lunes a viernes (8:00–17:20).',
    scheduleInvalidOrder: 'La fecha y hora de devolución deben ser posteriores al retiro.',
    scheduleInvalidPast: 'La hora de retiro no puede estar en el pasado.',
    scheduleInvalidMonth: 'La duración «Menos de un mes» no puede superar 31 días.',
    scheduleReady: 'Todo está disponible en ese horario.',
    schedulePickFirst: 'Elige fecha y horario para confirmar la reserva.',
    scheduleConflicts: 'Algunos ítems no están disponibles en ese horario. Cambia la hora o quítalos.',
    itemUnavailableInSlot: 'No disponible en ese horario.',
    addToCart: 'Agregar al carrito',
    confirmReservation: 'Confirmar reserva',
    viewDetails: 'Ver detalles de {name}',
    changeDate: 'Cambiar fecha',
    clearFilters: 'Limpiar filtros',
    // Catalog tabs & cards
    tabProducts: 'Equipos',
    tabKits: 'Kits',
    tabSpaces: 'Espacios',
    availableOf: '{n} de {m} disponibles',
    availableCount: '{n} disponibles',
    unitNumberLabel: 'Número de dispositivo (obligatorio)',
    chooseUnitTitle: 'Elige el número de dispositivo',
    chooseUnitSubtitle: 'Selecciona la unidad específica que deseas reservar para tu horario.',
    unitStatusAvailable: 'Disponible',
    unitStatusUnavailable: 'No disponible',
    addToReservation: 'Agregar a la reserva',
    professorsOnly: 'Solo para profesores',
    noItemsMatch: 'No hay equipos disponibles con esos filtros. Prueba otra fecha o búsqueda.',
    // Tienda: encabezado, categorías, estanterías y enlaces rápidos
    heroTitle: 'Reservas.',
    cartButtonLabel: 'Tu reserva, {n} ítems',
    loginHeroTitle: 'Reservas USFQ.',
    loginHeroSubtitle: 'El equipo y espacios de COCOA para tus proyectos.',
    adminHeroTitle: 'Administración.',
    adminHeroSubtitle: 'Gestión de inventario, solicitudes y préstamos.',
    adminPendingLabel: 'Solicitudes en revisión',
    adminPendingOne: '1 solicitud espera tu revisión.',
    adminPendingMany: '{n} solicitudes esperan tu revisión.',
    heroSubtitle: 'El equipo profesional que necesitas para tu proyecto.',
    heroHoursLabel: 'Horario de atención',
    heroHours: 'Lun–Vie · 8:00–17:20',
    heroActiveNone: 'No tienes reservas activas.',
    heroActiveOne: 'Tienes 1 reserva activa.',
    heroActiveMany: 'Tienes {n} reservas activas.',
    categoriesLabel: 'Categorías',
    categoryAll: 'Todos',
    shelfAvailableTitle: 'Disponibles ahora.',
    shelfAvailableSub: 'Listos para tu próximo proyecto.',
    shelfFreeTitle: 'Libres en tu horario.',
    shelfFreeSub: 'Según las fechas de tu carrito.',
    shelfCountOne: '1 equipo para elegir.',
    shelfCountMany: '{n} equipos para elegir.',
    shelfKitsSub: 'Todo lo necesario en un solo préstamo.',
    shelfCamerasTitle: 'Cámaras.',
    shelfOpticsGripTitle: 'Óptica y Grip.',
    shelfSpacesSub: 'Estudios y laboratorios para profesores.',
    shelfPrev: 'Anteriores',
    shelfNext: 'Siguientes',
    resultsOne: '1 resultado.',
    resultsMany: '{n} resultados.',
    searchResultsTitle: 'Búsqueda.',
    // Pie de página
    footerDescription:
      'Sistema oficial de préstamo de equipos audiovisuales y espacios académicos — Colegio de Comunicación y Artes Contemporáneas (COCOA), Universidad San Francisco de Quito.',
    footerHoursTitle: 'Atención en Bodega',
    footerHours: 'Lunes a viernes, 08:00 a 17:20 (hora de Quito).',
    footerLocationTitle: 'Ubicación',
    footerLocation: 'Campus Cumbayá, Diego de Robles y Vía Interoceánica, Quito – Ecuador.',
    footerLinksTitle: 'Enlaces',
    footerCatalog: 'Catálogo de equipos',
    footerMyReservations: 'Mis reservas',
    footerRules: 'Reglamento de préstamo / Ayuda',
    footerCopyright: '© 2026 Universidad San Francisco de Quito (USFQ) · Bodega COCOA',
    footerCredit: 'Creado por MAP',
    rulesItems: [
      'Retiras y devuelves de lunes a viernes, de 8:00 a 17:20 (hora de Quito).',
      'Cada equipo queda en tu carrito 1 hora; si no envías la solicitud, se libera.',
      'El administrador revisa cada solicitud y te avisamos por correo y aquí.',
      'Puedes cancelar una reserva hasta 1 hora antes del retiro.',
      'Si no retiras a los 30 minutos o devuelves tarde, no podrás reservar durante 2 semanas.',
      'Los espacios (estudios y laboratorios) solo los reservan profesores.',
    ],
    maintenancePrefix: 'Nota de mantenimiento:',
    kitIncludes: 'Incluye:',
    quantityLabel: 'Cantidad',
    // Cart
    cartTitle: 'Tu reserva',
    cartEmpty: 'Tu carrito está vacío. Abre un equipo del catálogo para agregarlo.',
    cartExpiryInfo: 'Tu carrito se vacía en 1 h si no envías la solicitud.',
    cartExpirySoon: 'Tu carrito caduca en {time}',
    cartBarOne: '1 ítem',
    cartBarMany: '{n} ítems',
    cartItemsTitle: 'Ítems seleccionados',
    cartRemove: 'Quitar',
    reasonLabel: 'Motivo de la reserva (opcional)',
    reasonPlaceholder: 'Ej. Proyecto de clase de Cine documental',
    submitReservation: 'Enviar solicitud',
    submittingReservation: 'Enviando…',
    orderSubmittedTitle: 'Tu orden está siendo procesada, espera la aprobación',
    orderSubmittedBody: 'Te avisaremos por correo y en la campanita de notificaciones.',
    orderCodeLabel: 'Número de solicitud',
    newReservationBtn: 'Hacer otra reserva',
    // My reservations
    myReservationsTitle: 'Mis reservas',
    myReservationsEmpty: 'Aún no has realizado ninguna reserva.',
    cancelReservation: 'Cancelar reserva',
    cancelDisabledHint: 'Solo se cancela hasta 1 h antes',
    cancelConfirmTitle: '¿Cancelar esta reserva?',
    cancelConfirmBody: 'Esta acción liberará los equipos y no se puede deshacer.',
    ratedBadge: 'Calificado',
    // Notifications
    notificationsTitle: 'Notificaciones',
    notificationsEmpty: 'No tienes notificaciones por ahora.',
    markAllRead: 'Marcar todo leído',
    emailBadgeSent: 'Correo enviado',
    emailBadgeInApp: 'Aviso en la app',
    // Calificación del usuario (solo el administrador califica)
    ratingModalUserTitle: 'Califica al usuario',
    ratingScoreLabel: 'Calificación (1 a 5 estrellas)',
    ratingStarsAria: '{score} de 5 estrellas',
    ratingIncidentTitle: 'Registro de la incidencia',
    ratingIncidentHint: 'Con menos de 5 estrellas indica qué ítem y qué pasó. Queda en el registro del usuario.',
    ratingItemsLabel: 'Ítems afectados',
    ratingItemsError: 'Marca al menos un ítem afectado.',
    ratingReasonLabel: 'Motivo',
    ratingReasonError: 'Elige un motivo.',
    ratingNoteLabel: 'Observación (opcional)',
    ratingNoteRequiredLabel: 'Observación',
    ratingNotePlaceholder: 'Qué se encontró al recibir el equipo',
    ratingNoteError: 'Con «Otro», describe lo ocurrido.',
    ratingReasons: {
      entrega_tardia: 'Entrega tardía',
      equipo_sucio: 'Equipo sucio o desordenado',
      accesorios_incompletos: 'Accesorios incompletos',
      dano_fisico: 'Daño físico / mal uso',
      otro: 'Otro',
    },
    ratingSubmit: 'Guardar calificación',
    receivedUserRating: 'Calificación que recibiste: {score}/5',
    colRating: 'Calificación',
    ratingNone: 'Sin calificaciones',
    ratingHistoryOpen: 'Ver registro de calificaciones',
    ratingHistoryTitle: 'Registro de calificaciones',
    ratingAverageOne: 'Promedio {avg} de 5 · 1 calificación',
    ratingAverageMany: 'Promedio {avg} de 5 · {count} calificaciones',
    ratingHistoryIncidents: 'Calificaciones menores a 5',
    ratingHistoryEmpty: 'Sin incidencias: todas sus calificaciones son de 5 estrellas.',
    ratingHistoryEmptyNone: 'Este usuario aún no tiene calificaciones.',
    ratingHistoryNoDetail: 'Sin detalle de ítems ni motivo: se registró antes del historial de incidencias.',
    ratingHistoryReservation: 'Reserva {code}',
    // Admin Inbox & Deliveries
    pendingTitle: 'Solicitudes en revisión',
    pendingEmpty: 'No hay solicitudes pendientes.',
    approveBtn: 'Aprobar',
    rejectBtn: 'Rechazar',
    rejectReasonLabel: 'Motivo del rechazo (opcional)',
    approvedSuccessBanner: 'Reserva aprobada. Se registró el comprobante para {n} contactos de seguridad.',
    editCartToggle: 'Modificar ítems',
    deliveriesTitle: 'Control de entregas y devoluciones',
    deliveriesEmpty: 'No hay reservas aprobadas o retiradas en curso.',
    markPickedUp: 'Registrar retiro',
    markReturned: 'Registrar devolución',
    cancelByAdmin: 'Cancelar por incumplimiento',
    // Admin Inventory
    inventoryTitle: 'Gestión de inventario y espacios',
    inventoryAssetsTitle: 'Unidades físicas (Assets)',
    inventorySpacesTitle: 'Espacios (Estudio y Laboratorios)',
    statusLabel: 'Estado',
    maintenanceNoteLabel: 'Nota de mantenimiento (opcional)',
    saveChanges: 'Guardar cambios',
    savedOk: 'Cambios guardados.',
    // Admin Users
    usersTitle: 'Gestión de usuarios',
    createUserTitle: 'Crear nuevo usuario institucional',
    fullNameLabel: 'Nombre completo (obligatorio)',
    roleLabel: 'Rol (obligatorio)',
    isProfessorCheck: 'Marcar como Profesor (puede reservar espacios)',
    createUserBtn: 'Crear usuario',
    userCreatedOk: 'Usuario creado correctamente.',
    toggleProfessor: 'Etiqueta Profesor',
    block14Days: 'Bloquear 14 días',
    unblockUser: 'Desbloquear',
    activeAdminsHint: 'Regla D18: siempre deben existir al menos 2 administradores activos.',
    // Admin Reports & Security Contacts
    reportsTitle: 'Reportes en Excel y contactos de seguridad',
    exportReceiptBtn: 'Comprobante (.xlsx)',
    exportMostRentedBtn: 'Ítems más rentados (.xlsx)',
    exportByUserBtn: 'Rentado por usuario (.xlsx)',
    securityContactsTitle: 'Contactos de seguridad (destinatarios de comprobantes)',
    contactNameLabel: 'Nombre (obligatorio)',
    contactEmailLabel: 'Correo (obligatorio)',
    addContactBtn: 'Agregar contacto',
    removeContactBtn: 'Quitar',
    // Status labels
    reservationStatuses: {
      en_revision: 'En revisión',
      aprobada: 'Aprobada',
      rechazada: 'Rechazada',
      retirada: 'Retirada',
      devuelta: 'Devuelta',
      cancelada: 'Cancelada',
      vencida: 'Vencida (no retirada)',
      devolucion_tardia: 'Devolución tardía',
    } as Record<ReservationStatus, string>,
    inventoryStatuses: {
      disponible: 'Disponible',
      no_disponible: 'No disponible',
      mantenimiento: 'Mantenimiento',
      danado: 'Dañado',
      extraviado: 'Extraviado',
    } as Record<InventoryStatus, string>,
    // Píldora óptica: microinteracciones
    stepperAvailable: '{n} disp.',
    addedToCart: 'Agregado',
    searchClear: 'Borrar búsqueda',
    slideToConfirm: 'Desliza para confirmar reserva',
    slideDone: 'Reserva enviada',
    slideHint: 'Arrastra el círculo hasta el final. Con el teclado: mantén Enter o Espacio, o pulsa Fin.',
    slideError: 'No se envió. Desliza para reintentar.',
    holdToCancel: 'Mantén para cancelar',
    holdToReject: 'Mantén para rechazar',
    holdToRemove: 'Mantén para quitar',
    holdCancelled: '✓ Cancelado',
    holdRejected: '✓ Rechazado',
    holdRemoved: '✓ Quitado',
    holdHint: 'Mantén presionado un segundo, con el dedo, el ratón o la tecla Enter o Espacio.',
    copyLabel: 'Copiar {value}',
    copied: 'Copiado al portapapeles',
    copyFailed: 'No se pudo copiar',
    holdConfirmReject: '¿Rechazar la solicitud {code}? Se avisará al solicitante.',
    holdConfirmRemove: '¿Quitar a {name} de los contactos de Seguridad?',
    // Textos que antes estaban escritos en los componentes
    mainNavLabel: 'Navegación principal',
    switchLangLabel: 'Cambiar el idioma a inglés',
    reasonPrefix: 'Motivo:',
    roleUser: 'Usuario',
    makeUserBtn: '→ Usuario',
    makeAdminBtn: '→ Administrador',
    addProfessorBtn: '+ Profesor',
    removeProfessorBtn: '− Profesor',
    blockedTag: 'Bloqueado',
    blockedUntilTag: 'Bloqueado ({date})',
    colName: 'Nombre',
    colEmail: 'Correo',
    colRole: 'Rol',
    colNotes: 'Notas',
    colActions: 'Acciones',
    // Errores: los del servidor llegan en los dos idiomas; los de Supabase y la red se traducen aquí
    errorGeneric: 'Algo salió mal. Inténtalo de nuevo.',
    errorNetwork: 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.',
    errorSession: 'Tu sesión expiró. Vuelve a iniciar sesión.',
    errorRateLimit: 'Demasiados intentos. Espera un momento e inténtalo de nuevo.',
    errorLoadCatalog: 'No se pudo cargar el catálogo.',
    errorLoadReservations: 'No se pudieron cargar tus reservas.',
    errorLoadAdmin: 'No se pudieron cargar los datos del panel.',
    errorSaveChanges: 'No se pudieron guardar los cambios.',
    errorCreateReservation: 'No se pudo crear la reserva.',
    loginErrorInvalid: 'Correo o contraseña incorrectos.',
    loginErrorNotConfirmed: 'Tu correo aún no está confirmado. Contacta al administrador.',
    // Reportes en Excel: columnas, hojas y archivos
    itemTypes: { asset: 'Unidad', stock: 'Stock', kit: 'Kit', space: 'Espacio' },
    durationTypes: { menos_de_un_mes: 'Menos de un mes', durante_el_semestre: 'Durante el semestre' },
    xlsxCode: 'Código',
    xlsxUser: 'Usuario',
    xlsxStudent: 'Estudiante',
    xlsxEmail: 'Correo',
    xlsxItem: 'Ítem',
    xlsxItems: 'Ítems',
    xlsxType: 'Tipo',
    xlsxQuantity: 'Cantidad',
    xlsxSchedule: 'Horario',
    xlsxPickup: 'Retiro',
    xlsxReturn: 'Devolución',
    xlsxDuration: 'Duración',
    xlsxStatus: 'Estado',
    xlsxReason: 'Motivo',
    xlsxReservations: 'Reservas',
    xlsxTotalQuantity: 'Cantidad total',
    xlsxNoData: 'Sin datos',
    xlsxNoReservations: 'Sin reservas',
    xlsxSheetReceipt: 'Comprobante',
    xlsxSheetMostRented: 'Ítems más rentados',
    xlsxSheetByUser: 'Rentado por usuario',
    xlsxFileReceipt: 'Comprobante_{code}.xlsx',
    xlsxFileMostRented: 'Items_Mas_Rentados_USFQ.xlsx',
    xlsxFileByUser: 'Rentado_Por_Usuario_USFQ.xlsx',
  },
  en: {
    brandLogoAlt: 'USFQ - Bodega COCOA',
    brandSubtitle: 'Equipment & Space Lending · COCOA',
    langLabel: 'ES',
    logout: 'Sign out',
    loading: 'Loading…',
    sending: 'Sending…',
    back: 'Back',
    close: 'Close',
    confirm: 'Confirm',
    cancel: 'Cancel',
    save: 'Save',
    searchPlaceholder: 'Search equipment, kits or spaces…',
    allCategories: 'All categories',
    // Login
    loginTitle: 'Sign in with your institutional account',
    loginSubtitle:
      'Accounts are created solely by the faculty administrator. Use your @usfq.edu.ec or @estud.usfq.edu.ec email.',
    emailLabel: 'Institutional email (required)',
    emailPlaceholder: 'user@estud.usfq.edu.ec',
    passwordLabel: 'Password (required)',
    passwordPlaceholder: 'Your password',
    loginButton: 'Sign in',
    forgotPasswordLink: 'Forgot your password?',
    resetTitle: 'Reset password',
    resetSubtitle: 'We will send a recovery link to your institutional email.',
    resetButton: 'Send recovery link',
    resetSent: 'If your email exists in the system, you will receive a password reset link.',
    loginErrorEmpty: 'Enter your institutional email and password.',
    loginErrorDomain: 'Use your institutional email (@usfq.edu.ec or @estud.usfq.edu.ec).',
    // Navigation & Roles
    navCatalog: 'Catalog',
    navMyReservations: 'My reservations',
    navAdminInbox: 'Requests',
    navAdminDeliveries: 'Pickups & Returns',
    navAdminInventory: 'Inventory',
    navAdminUsers: 'Users',
    navAdminReports: 'Reports',
    roleAdmin: 'Administrator',
    roleProfessor: 'Professor',
    roleStudent: 'Student',
    blockedBannerTitle: 'Your profile has an active block',
    blockedBannerBody: 'You cannot make new reservations until',
    // Date-first selector
    scheduleTitle: 'Date and time',
    scheduleHint:
      'Monday to Friday, 8:00 to 17:20 (Quito time).',
    pickupDate: 'Pickup date (required)',
    pickupTime: 'Pickup time (required)',
    returnDate: 'Return date (required)',
    returnTime: 'Return time (required)',
    durationLabel: 'Reservation duration (required)',
    durationLessMonth: 'Less than a month',
    durationSemester: 'During the semester',
    scheduleInvalidWeekend: 'Pickups and returns are only allowed Monday to Friday (8:00–17:20).',
    scheduleInvalidOrder: 'Return date and time must be after pickup.',
    scheduleInvalidPast: 'Pickup time cannot be in the past.',
    scheduleInvalidMonth: 'Duration "Less than a month" cannot exceed 31 days.',
    scheduleReady: 'Everything is available in that slot.',
    schedulePickFirst: 'Choose a date and time to confirm the reservation.',
    scheduleConflicts: 'Some items are not available in that slot. Change the time or remove them.',
    itemUnavailableInSlot: 'Not available in that slot.',
    addToCart: 'Add to cart',
    confirmReservation: 'Confirm reservation',
    viewDetails: 'View details of {name}',
    changeDate: 'Change date',
    clearFilters: 'Clear filters',
    // Catalog tabs & cards
    tabProducts: 'Equipment',
    tabKits: 'Kits',
    tabSpaces: 'Spaces',
    availableOf: '{n} of {m} available',
    availableCount: '{n} available',
    unitNumberLabel: 'Device number (required)',
    chooseUnitTitle: 'Choose device number',
    chooseUnitSubtitle: 'Select the specific unit you want to reserve for your slot.',
    unitStatusAvailable: 'Available',
    unitStatusUnavailable: 'Unavailable',
    addToReservation: 'Add to reservation',
    professorsOnly: 'Professors only',
    noItemsMatch: 'No items available for those filters. Try another date or search.',
    // Store: header, categories and shelves
    heroTitle: 'Reservations.',
    cartButtonLabel: 'Your reservation, {n} items',
    loginHeroTitle: 'Reservas USFQ.',
    loginHeroSubtitle: 'COCOA’s equipment and spaces for your projects.',
    adminHeroTitle: 'Administration.',
    adminHeroSubtitle: 'Inventory, requests and loans.',
    adminPendingLabel: 'Requests under review',
    adminPendingOne: '1 request awaits your review.',
    adminPendingMany: '{n} requests await your review.',
    heroSubtitle: 'The professional gear your project needs.',
    heroHoursLabel: 'Service hours',
    heroHours: 'Mon–Fri · 8:00–17:20',
    heroActiveNone: 'You have no active reservations.',
    heroActiveOne: 'You have 1 active reservation.',
    heroActiveMany: 'You have {n} active reservations.',
    categoriesLabel: 'Categories',
    categoryAll: 'All',
    shelfAvailableTitle: 'Available now.',
    shelfAvailableSub: 'Ready for your next project.',
    shelfFreeTitle: 'Free in your time slot.',
    shelfFreeSub: 'Based on your cart dates.',
    shelfCountOne: '1 item to choose from.',
    shelfCountMany: '{n} items to choose from.',
    shelfKitsSub: 'Everything you need in one loan.',
    shelfCamerasTitle: 'Cameras.',
    shelfOpticsGripTitle: 'Optics & Grip.',
    shelfSpacesSub: 'Studios and labs for professors.',
    shelfPrev: 'Previous',
    shelfNext: 'Next',
    resultsOne: '1 result.',
    resultsMany: '{n} results.',
    searchResultsTitle: 'Search.',
    // Footer
    footerDescription:
      'Official loan system for audiovisual equipment and academic spaces — College of Communication and Contemporary Arts (COCOA), Universidad San Francisco de Quito.',
    footerHoursTitle: 'Bodega hours',
    footerHours: 'Monday to Friday, 08:00 to 17:20 (Quito time).',
    footerLocationTitle: 'Location',
    footerLocation: 'Cumbayá campus, Diego de Robles and Vía Interoceánica, Quito – Ecuador.',
    footerLinksTitle: 'Links',
    footerCatalog: 'Equipment catalog',
    footerMyReservations: 'My reservations',
    footerRules: 'Loan rules / Help',
    footerCopyright: '© 2026 Universidad San Francisco de Quito (USFQ) · Bodega COCOA',
    footerCredit: 'Created by MAP',
    rulesItems: [
      'Pick up and return Monday to Friday, 8:00 to 17:20 (Quito time).',
      'Each item stays in your cart for 1 hour; if you don’t submit the request, it is released.',
      'The administrator reviews every request and we notify you by email and here.',
      'You can cancel a reservation up to 1 hour before pickup.',
      'If you don’t pick up within 30 minutes or return late, you can’t reserve for 2 weeks.',
      'Spaces (studios and labs) can only be reserved by professors.',
    ],
    maintenancePrefix: 'Maintenance note:',
    kitIncludes: 'Includes:',
    quantityLabel: 'Quantity',
    // Cart
    cartTitle: 'Your reservation',
    cartEmpty: 'Your cart is empty. Open an item from the catalog to add it.',
    cartExpiryInfo: 'Your cart expires in 1 h if you do not submit.',
    cartExpirySoon: 'Cart expires in {time}',
    cartBarOne: '1 item',
    cartBarMany: '{n} items',
    cartItemsTitle: 'Selected items',
    cartRemove: 'Remove',
    reasonLabel: 'Reservation reason (optional)',
    reasonPlaceholder: 'E.g. Documentary film class project',
    submitReservation: 'Submit request',
    submittingReservation: 'Sending…',
    orderSubmittedTitle: 'Your order is being processed, wait for approval',
    orderSubmittedBody: 'We will notify you by email and in the notification bell.',
    orderCodeLabel: 'Request number',
    newReservationBtn: 'Create another reservation',
    // My reservations
    myReservationsTitle: 'My reservations',
    myReservationsEmpty: 'You have not made any reservations yet.',
    cancelReservation: 'Cancel reservation',
    cancelDisabledHint: 'Only cancellable up to 1 h before',
    cancelConfirmTitle: 'Cancel this reservation?',
    cancelConfirmBody: 'This will release the reserved items and cannot be undone.',
    ratedBadge: 'Rated',
    // Notifications
    notificationsTitle: 'Notifications',
    notificationsEmpty: 'No notifications yet.',
    markAllRead: 'Mark all read',
    emailBadgeSent: 'Email sent',
    emailBadgeInApp: 'In-app notice',
    // User rating (only administrators rate)
    ratingModalUserTitle: 'Rate user',
    ratingScoreLabel: 'Rating (1 to 5 stars)',
    ratingStarsAria: '{score} out of 5 stars',
    ratingIncidentTitle: 'Incident record',
    ratingIncidentHint: 'With fewer than 5 stars, say which item and what happened. It stays in the user’s record.',
    ratingItemsLabel: 'Affected items',
    ratingItemsError: 'Select at least one affected item.',
    ratingReasonLabel: 'Reason',
    ratingReasonError: 'Choose a reason.',
    ratingNoteLabel: 'Note (optional)',
    ratingNoteRequiredLabel: 'Note',
    ratingNotePlaceholder: 'What you found when the equipment came back',
    ratingNoteError: 'With "Other", describe what happened.',
    ratingReasons: {
      entrega_tardia: 'Late return',
      equipo_sucio: 'Dirty or untidy equipment',
      accesorios_incompletos: 'Missing accessories',
      dano_fisico: 'Physical damage / misuse',
      otro: 'Other',
    },
    ratingSubmit: 'Save rating',
    receivedUserRating: 'Rating you received: {score}/5',
    colRating: 'Rating',
    ratingNone: 'No ratings',
    ratingHistoryOpen: 'View rating record',
    ratingHistoryTitle: 'Rating record',
    ratingAverageOne: 'Average {avg} of 5 · 1 rating',
    ratingAverageMany: 'Average {avg} of 5 · {count} ratings',
    ratingHistoryIncidents: 'Ratings below 5',
    ratingHistoryEmpty: 'No incidents: all their ratings are 5 stars.',
    ratingHistoryEmptyNone: 'This user has no ratings yet.',
    ratingHistoryNoDetail: 'No item or reason details: recorded before the incident log existed.',
    ratingHistoryReservation: 'Reservation {code}',
    // Admin Inbox & Deliveries
    pendingTitle: 'Requests under review',
    pendingEmpty: 'No pending requests.',
    approveBtn: 'Approve',
    rejectBtn: 'Reject',
    rejectReasonLabel: 'Rejection reason (optional)',
    approvedSuccessBanner: 'Reservation approved. Receipt logged for {n} security contacts.',
    editCartToggle: 'Edit items',
    deliveriesTitle: 'Pickups & Returns control',
    deliveriesEmpty: 'No approved or picked-up reservations right now.',
    markPickedUp: 'Mark picked up',
    markReturned: 'Mark returned',
    cancelByAdmin: 'Cancel for non-compliance',
    // Admin Inventory
    inventoryTitle: 'Inventory & spaces management',
    inventoryAssetsTitle: 'Physical units (Assets)',
    inventorySpacesTitle: 'Spaces (Studio & Labs)',
    statusLabel: 'Status',
    maintenanceNoteLabel: 'Maintenance note (optional)',
    saveChanges: 'Save changes',
    savedOk: 'Changes saved.',
    // Admin Users
    usersTitle: 'User management',
    createUserTitle: 'Create institutional user',
    fullNameLabel: 'Full name (required)',
    roleLabel: 'Role (required)',
    isProfessorCheck: 'Mark as Professor (can reserve spaces)',
    createUserBtn: 'Create user',
    userCreatedOk: 'User created successfully.',
    toggleProfessor: 'Professor tag',
    block14Days: 'Block 14 days',
    unblockUser: 'Unblock',
    activeAdminsHint: 'Rule D18: at least 2 active administrators must always remain.',
    // Admin Reports & Security Contacts
    reportsTitle: 'Excel reports & security contacts',
    exportReceiptBtn: 'Receipt (.xlsx)',
    exportMostRentedBtn: 'Most rented items (.xlsx)',
    exportByUserBtn: 'Rentals by user (.xlsx)',
    securityContactsTitle: 'Security contacts (receipt recipients)',
    contactNameLabel: 'Name (required)',
    contactEmailLabel: 'Email (required)',
    addContactBtn: 'Add contact',
    removeContactBtn: 'Remove',
    // Status labels
    reservationStatuses: {
      en_revision: 'Under review',
      aprobada: 'Approved',
      rechazada: 'Rejected',
      retirada: 'Picked up',
      devuelta: 'Returned',
      cancelada: 'Cancelled',
      vencida: 'Expired',
      devolucion_tardia: 'Late return',
    } as Record<ReservationStatus, string>,
    inventoryStatuses: {
      disponible: 'Available',
      no_disponible: 'Unavailable',
      mantenimiento: 'Maintenance',
      danado: 'Damaged',
      extraviado: 'Lost',
    } as Record<InventoryStatus, string>,
    // Optical pill: microinteractions
    stepperAvailable: '{n} avail.',
    addedToCart: 'Added',
    searchClear: 'Clear search',
    slideToConfirm: 'Slide to confirm reservation',
    slideDone: 'Reservation sent',
    slideHint: 'Drag the circle to the end. With the keyboard: hold Enter or Space, or press End.',
    slideError: 'Not sent. Slide to try again.',
    holdToCancel: 'Hold to cancel',
    holdToReject: 'Hold to reject',
    holdToRemove: 'Hold to remove',
    holdCancelled: '✓ Cancelled',
    holdRejected: '✓ Rejected',
    holdRemoved: '✓ Removed',
    holdHint: 'Press and hold for a second, with your finger, the mouse, or the Enter or Space key.',
    copyLabel: 'Copy {value}',
    copied: 'Copied to clipboard',
    copyFailed: "Couldn't copy",
    holdConfirmReject: 'Reject request {code}? The requester will be notified.',
    holdConfirmRemove: 'Remove {name} from the Security contacts?',
    // Strings that used to be written inside the components
    mainNavLabel: 'Main navigation',
    switchLangLabel: 'Switch language to Spanish',
    reasonPrefix: 'Reason:',
    roleUser: 'User',
    makeUserBtn: '→ User',
    makeAdminBtn: '→ Administrator',
    addProfessorBtn: '+ Professor',
    removeProfessorBtn: '− Professor',
    blockedTag: 'Blocked',
    blockedUntilTag: 'Blocked ({date})',
    colName: 'Name',
    colEmail: 'Email',
    colRole: 'Role',
    colNotes: 'Notes',
    colActions: 'Actions',
    // Errors
    errorGeneric: 'Something went wrong. Please try again.',
    errorNetwork: 'Can’t reach the server. Check your connection and try again.',
    errorSession: 'Your session expired. Please sign in again.',
    errorRateLimit: 'Too many attempts. Wait a moment and try again.',
    errorLoadCatalog: 'The catalog could not be loaded.',
    errorLoadReservations: 'Your reservations could not be loaded.',
    errorLoadAdmin: 'The dashboard data could not be loaded.',
    errorSaveChanges: 'The changes could not be saved.',
    errorCreateReservation: 'The reservation could not be created.',
    loginErrorInvalid: 'Incorrect email or password.',
    loginErrorNotConfirmed: 'Your email is not confirmed yet. Contact the administrator.',
    // Excel reports: columns, sheets and files
    itemTypes: { asset: 'Unit', stock: 'Stock', kit: 'Kit', space: 'Space' },
    durationTypes: { menos_de_un_mes: 'Less than a month', durante_el_semestre: 'During the semester' },
    xlsxCode: 'Code',
    xlsxUser: 'User',
    xlsxStudent: 'Student',
    xlsxEmail: 'Email',
    xlsxItem: 'Item',
    xlsxItems: 'Items',
    xlsxType: 'Type',
    xlsxQuantity: 'Quantity',
    xlsxSchedule: 'Schedule',
    xlsxPickup: 'Pickup',
    xlsxReturn: 'Return',
    xlsxDuration: 'Duration',
    xlsxStatus: 'Status',
    xlsxReason: 'Reason',
    xlsxReservations: 'Reservations',
    xlsxTotalQuantity: 'Total quantity',
    xlsxNoData: 'No data',
    xlsxNoReservations: 'No reservations',
    xlsxSheetReceipt: 'Receipt',
    xlsxSheetMostRented: 'Most rented items',
    xlsxSheetByUser: 'Rentals by user',
    xlsxFileReceipt: 'Receipt_{code}.xlsx',
    xlsxFileMostRented: 'Most_Rented_Items_USFQ.xlsx',
    xlsxFileByUser: 'Rentals_By_User_USFQ.xlsx',
  },
} as const;

export function formatT(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v)),
    template
  );
}

export function getPublicAvailabilityLabel(
  status: InventoryStatus,
  lang: Language
): 'disponible' | 'no_disponible' {
  void lang;
  return status === 'disponible' ? 'disponible' : 'no_disponible';
}


// ---------------------------------------------------------------------------------------------------------
// Categorías de la base de datos (v_catalogo.category): vienen en español y no están fijas.
// ---------------------------------------------------------------------------------------------------------

/** Clave de comparación: sin tildes, en minúsculas, sin signos y con un solo espacio entre palabras. */
function claveCategoria(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' y ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Nombre en inglés de cada categoría conocida, por su clave normalizada. */
const CATEGORIAS_EN: Record<string, string> = {
  todos: 'All',
  todas: 'All',
  'accesorios de camara': 'Camera Accessories',
  'accesorios de video': 'Video Accessories',
  camaras: 'Cameras',
  camara: 'Camera',
  default: 'General',
  general: 'General',
  equipos: 'Equipment',
  foto: 'Photography',
  fotografia: 'Photography',
  'grabadoras y mezcladoras': 'Recorders & Mixers',
  grip: 'Grip',
  interactividad: 'Interactivity',
  'luces y accesorios': 'Lighting & Accessories',
  mojo: 'MOJO',
  'medios interactivos': 'Interactive Media',
  'microfonos y accesorios': 'Microphones & Accessories',
  'microfonia y accesorios': 'Microphones & Accessories',
  'optica y grip': 'Optics & Grip',
  optica: 'Optics',
  sonido: 'Sound',
  audio: 'Audio',
  espacios: 'Spaces',
  estudios: 'Studios',
  kits: 'Kits',
  tripodes: 'Tripods',
  'salas de proyeccion': 'Projection Rooms',
  maquina: 'Machine',
  maquinas: 'Machines',
};

/** Prefijos con un nombre propio detrás («Sala MS-204» → «Room MS-204»). */
const PREFIJOS_EN: [RegExp, string][] = [
  [/^sala\s+/i, 'Room '],
  [/^estudio\s+/i, 'Studio '],
  [/^laboratorio\s+/i, 'Lab '],
  [/^aula\s+/i, 'Classroom '],
];

/**
 * Nombre visible de una categoría de la base de datos. El valor original sigue siendo la clave del filtro;
 * esto solo cambia lo que se lee. Una categoría nueva que no esté en el diccionario se muestra tal cual,
 * sin espacios de más, en los dos idiomas.
 */
export function traducirCategoria(nombreCategoria: string | null | undefined, lang: Language): string {
  const limpio = (nombreCategoria ?? '').replace(/\s+/g, ' ').trim();
  if (!limpio || lang === 'es') return limpio;
  const directo = CATEGORIAS_EN[claveCategoria(limpio)];
  if (directo) return directo;
  for (const [patron, prefijo] of PREFIJOS_EN) {
    if (patron.test(limpio)) return prefijo + limpio.replace(patron, '');
  }
  return limpio;
}

// ---------------------------------------------------------------------------------------------------------
// Motivo de bloqueo (profiles.block_reason): texto guardado en la base; el servidor lo escribe «es / en».
// ---------------------------------------------------------------------------------------------------------

/** Motivo del bloqueo manual que guarda el panel del admin (en los dos idiomas, como los del servidor). */
export const MOTIVO_BLOQUEO_MANUAL =
  'Bloqueo manual del administrador (14 días) / Manual administrator block (14 days)';

const MOTIVOS_BLOQUEO_EN: Record<string, string> = {
  // Bloqueos manuales guardados antes de que el motivo se escribiera en los dos idiomas
  'bloqueo manual del administrador 14 dias': 'Manual administrator block (14 days)',
};

/** Muestra la mitad del motivo que corresponde al idioma; un motivo desconocido se muestra tal cual. */
export function traducirMotivoBloqueo(motivo: string | null | undefined, lang: Language): string {
  const texto = (motivo ?? '').trim();
  if (!texto) return '';
  const partes = texto.split(' / ');
  if (partes.length === 2) return (lang === 'en' ? partes[1] : partes[0]).trim();
  if (lang === 'en') return MOTIVOS_BLOQUEO_EN[claveCategoria(texto)] ?? texto;
  return texto;
}

// ---------------------------------------------------------------------------------------------------------
// Mensajes de error: se guardan sin traducir y se traducen al mostrarlos, así cambian si cambia el idioma.
// ---------------------------------------------------------------------------------------------------------

type Textos = (typeof translations)['es'];
/** Claves de translations cuyo valor es un texto simple (no listas ni diccionarios). */
export type ClaveTexto = { [K in keyof Textos]: Textos[K] extends string ? K : never }[keyof Textos];

/** Error de la propia app: lleva la clave del texto, no el texto, para mostrarse en el idioma activo. */
export class ErrorTraducible extends Error {
  constructor(
    public clave: ClaveTexto,
    public vars: Record<string, string | number> = {}
  ) {
    super(clave);
    this.name = 'ErrorTraducible';
  }
}

/** Mensajes en inglés de Supabase y del navegador que la app sabe traducir. */
const ERRORES_CONOCIDOS: [RegExp, ClaveTexto][] = [
  [/failed to fetch|networkerror|network request failed|load failed|fetch failed/i, 'errorNetwork'],
  [/invalid login credentials/i, 'loginErrorInvalid'],
  [/email not confirmed/i, 'loginErrorNotConfirmed'],
  [/jwt expired|invalid jwt|refresh token|session.*(missing|expired|not found)/i, 'errorSession'],
  [/rate limit|too many requests/i, 'errorRateLimit'],
];

/**
 * Texto de un error en el idioma activo. `respaldo` es lo que se muestra si el error no se reconoce
 * (por ejemplo, un error de la base de datos en inglés): mejor un mensaje claro que uno técnico en otro idioma.
 */
export function mensajeError(err: unknown, lang: Language, respaldo: ClaveTexto = 'errorGeneric'): string {
  if (err === null || err === undefined || err === '') return '';
  const t = translations[lang];
  if (err instanceof ErrorTraducible) return formatT(t[err.clave], err.vars);

  const posible = err as { name?: string; message?: unknown; messageEn?: unknown };
  const mensaje = typeof err === 'string' ? err : typeof posible.message === 'string' ? posible.message : '';

  const conocido = ERRORES_CONOCIDOS.find(([patron]) => patron.test(mensaje));
  if (conocido) return t[conocido[1]];

  // ApiError: el servidor responde en los dos idiomas (error / error_en)
  if (posible.name === 'ApiError' && mensaje && !/^Error \d{3}$/.test(mensaje)) {
    return lang === 'en' && typeof posible.messageEn === 'string' && posible.messageEn
      ? posible.messageEn
      : mensaje;
  }

  if (mensaje) console.warn('[i18n] Error sin traducción:', mensaje);
  return t[respaldo];
}
