import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Lock, Minus, Plus, Wrench, X } from 'lucide-react';
import { formatT, translations } from '../i18n/translations';
import { duracionToken, emitirBurbujas, emitirFlotante, empujar, movimientoReducido } from '../lib/microinteracciones';
import { useCierreAnimado } from '../lib/useCierreAnimado';
import { recibirEnCarrito, volarAlCarrito } from '../lib/vueloCarrito';
import { GlassButton } from './liquid-glass/glass-button';
import type { AssetUnit, Language } from '../types';
import { InventoryStatusPill } from './StatusPill';

export interface DetailSelection {
  unit?: AssetUnit;
  quantity: number;
}

interface ItemDetailModalProps {
  lang: Language;
  title: string;
  imageUrl: string | null;
  fallbackIcon: ReactNode;
  category: string;
  description?: string | null;
  extra?: ReactNode;
  maintenanceNote?: string | null;
  availableNow: number;
  total: number;
  /** Ítems numerados (D16): el usuario elige la unidad exacta, p. ej. Oculus Quest #6 */
  units?: AssetUnit[];
  unavailableAssetIds?: Set<number>;
  inCartAssetIds?: Set<number>;
  /** Ítems con stock: permite elegir cantidad hasta este máximo */
  maxQuantity?: number;
  /** Motivo por el que no se puede agregar (solo profesores, perfil bloqueado) */
  lockedReason?: string | null;
  onAdd: (selection: DetailSelection) => void;
  onClose: () => void;
}

export function ItemDetailModal({
  lang,
  title,
  imageUrl,
  fallbackIcon,
  category,
  description,
  extra,
  maintenanceNote,
  availableNow,
  total,
  units,
  unavailableAssetIds = new Set(),
  inCartAssetIds = new Set(),
  maxQuantity,
  lockedReason,
  onAdd,
  onClose,
}: ItemDetailModalProps) {
  const t = translations[lang];
  const { cerrando, cerrar } = useCierreAnimado(onClose);
  const [imgBroken, setImgBroken] = useState(!imageUrl);
  const [quantity, setQuantity] = useState(1);
  const [agregado, setAgregado] = useState(false);
  const mediaRef = useRef<HTMLDivElement>(null);
  const agregarRef = useRef<HTMLButtonElement>(null);
  const agregando = useRef(false);

  /** Stepper: micro-empujón en la dirección del cambio y un «+1» / «−1» que sube y se desvanece */
  function cambiarCantidad(boton: HTMLButtonElement, delta: 1 | -1) {
    setQuantity(qty + delta);
    empujar(boton, delta);
    emitirFlotante(boton, delta > 0 ? '+1' : '−1');
  }

  const canPickUnit = (u: AssetUnit) =>
    u.status === 'disponible' && !unavailableAssetIds.has(u.id) && !inCartAssetIds.has(u.id);
  const [selectedId, setSelectedId] = useState<number | null>(
    () => units?.find(canPickUnit)?.id ?? null
  );
  const selectedUnit = units?.find((u) => u.id === selectedId && canPickUnit(u)) || null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cerrar]);

  const qtyMax = Math.max(1, Math.min(maxQuantity ?? 1, availableNow));
  const qty = Math.min(quantity, qtyMax);
  const canAdd =
    !lockedReason && availableNow > 0 && (units ? selectedUnit !== null : true);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      data-cerrando={cerrando || undefined}
      onClick={(e) => {
        if (e.target === e.currentTarget) cerrar();
      }}
    >
      <div
        className="modal-panel detalle-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detalle-titulo"
      >
        <button type="button" className="detalle-cerrar" aria-label={t.close} onClick={() => cerrar()}>
          <X size={18} aria-hidden="true" />
        </button>

        <div className="detalle-media" ref={mediaRef}>
          {imgBroken ? (
            <div className="item-media-fallback">{fallbackIcon}</div>
          ) : (
            <img src={imageUrl || ''} alt={title} onError={() => setImgBroken(true)} />
          )}
        </div>

        <div className="detalle-cuerpo stack-md">
          <div className="stack-sm">
            <span className="helper-text">{category}</span>
            <h2 id="detalle-titulo">{title}</h2>
            <div className="row-wrap">
              <InventoryStatusPill
                status={availableNow > 0 ? 'disponible' : 'no_disponible'}
                lang={lang}
                isAdmin={false}
              />
              <span className="helper-text num">
                {formatT(t.availableOf, { n: availableNow, m: total })}
              </span>
            </div>
          </div>

          {description && <p className="detalle-descripcion">{description}</p>}
          {extra}

          {maintenanceNote && (
            <div className="banner banner-aviso">
              <Wrench size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>
                {t.maintenancePrefix} {maintenanceNote}
              </span>
            </div>
          )}

          {units && units.length > 0 && !lockedReason && (
            <div className="stack-sm" role="radiogroup" aria-label={t.chooseUnitTitle}>
              <span className="etiqueta-fuerte">{t.chooseUnitTitle}</span>
              {units.map((unit) => {
                const canPick = canPickUnit(unit);
                const isSelected = selectedUnit?.id === unit.id;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`unidad-opcion ${isSelected ? 'seleccionada' : ''}`}
                    disabled={!canPick}
                    onClick={() => setSelectedId(unit.id)}
                  >
                    <span className="stack-sm" style={{ gap: 'var(--espacio-1)' }}>
                      <strong>{unit.name}</strong>
                      {unit.serial_number && (
                        <span className="helper-text num">S/N: {unit.serial_number}</span>
                      )}
                      {/* D15: la nota solo se muestra en mantenimiento */}
                      {unit.status === 'mantenimiento' && unit.maintenance_note && (
                        <span className="helper-text" style={{ color: 'var(--estado-aviso)' }}>
                          {t.maintenancePrefix} {unit.maintenance_note}
                        </span>
                      )}
                    </span>
                    {isSelected ? (
                      <Check size={18} aria-hidden="true" className="unidad-check" />
                    ) : (
                      !canPick && <span className="helper-text">{t.unitStatusUnavailable}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {maxQuantity !== undefined && availableNow > 1 && !lockedReason && (
            <div className="row-between">
              <span className="etiqueta-fuerte">{t.quantityLabel}</span>
              {/* Píldora óptica de tres cámaras: − | cantidad · disponible | + */}
              <div className="stepper-optico optical-pill-dark" role="group" aria-label={t.quantityLabel}>
                <button
                  type="button"
                  aria-label={`${t.quantityLabel} −1`}
                  disabled={qty <= 1}
                  onClick={(e) => cambiarCantidad(e.currentTarget, -1)}
                >
                  <Minus size={18} aria-hidden="true" />
                </button>
                <span className="stepper-optico-valor num">
                  <output aria-live="polite">{qty}</output>
                  <span className="stepper-optico-disp">
                    <span aria-hidden="true">· </span>
                    {formatT(t.stepperAvailable, { n: qtyMax })}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={`${t.quantityLabel} +1`}
                  disabled={qty >= qtyMax}
                  onClick={(e) => cambiarCantidad(e.currentTarget, 1)}
                >
                  <Plus size={18} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {lockedReason ? (
            <span className="pill pill-neutro detalle-bloqueo">
              <Lock size={14} aria-hidden="true" />
              {lockedReason}
            </span>
          ) : (
            <GlassButton
              ref={agregarRef}
              type="button"
              material="tinted"
              size="lg"
              className="boton-vidrio-primario"
              disabled={!canAdd}
              aria-live="polite"
              onClick={() => {
                if (agregando.current) return;
                agregando.current = true;
                const seleccion = { unit: selectedUnit ?? undefined, quantity: qty };
                // «✓ Agregado» durante 220 ms con micro-burbujas; luego la miniatura despega de la foto
                // mientras el diálogo sale, y el ítem entra al carrito cuando aterriza en la bolsa
                setAgregado(true);
                emitirBurbujas(agregarRef.current);
                const espera = movimientoReducido() ? 0 : duracionToken('--duracion-agregado', 220);
                window.setTimeout(() => {
                  const vuelo = volarAlCarrito(mediaRef.current);
                  cerrar();
                  vuelo.then(() => {
                    onAdd(seleccion);
                    // Un instante para que la insignia ya muestre el número nuevo cuando rebota
                    window.setTimeout(recibirEnCarrito, 40);
                  });
                }, espera);
              }}
            >
              {agregado ? (
                <>
                  <Check size={18} aria-hidden="true" className="btn-agregado-check" />
                  <span>{t.addedToCart}</span>
                </>
              ) : (
                t.addToCart
              )}
            </GlassButton>
          )}
        </div>
      </div>
    </div>
  );
}
