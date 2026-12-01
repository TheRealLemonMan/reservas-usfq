import { useState } from 'react';
import { Check, Wrench } from 'lucide-react';
import { translations } from '../i18n/translations';
import type { AssetUnit, CatalogProduct, Language } from '../types';
import { InventoryStatusPill } from './StatusPill';

interface UnitPickerModalProps {
  lang: Language;
  product: CatalogProduct;
  units: AssetUnit[];
  unavailableAssetIds: Set<number>;
  inCartAssetIds: Set<number>;
  onSelectUnit: (unit: AssetUnit) => void;
  onClose: () => void;
}

export function UnitPickerModal({
  lang,
  product,
  units,
  unavailableAssetIds,
  inCartAssetIds,
  onSelectUnit,
  onClose,
}: UnitPickerModalProps) {
  const t = translations[lang];

  const availableUnits = units.filter(
    (u) =>
      u.status === 'disponible' &&
      !unavailableAssetIds.has(u.id) &&
      !inCartAssetIds.has(u.id)
  );

  const [selectedId, setSelectedId] = useState<number | null>(
    availableUnits[0]?.id ?? null
  );

  const selectedUnit = units.find((u) => u.id === selectedId) || null;

  return (
    <div className="modal-backdrop" role="presentation">
      <div
        className="modal-panel stack-md"
        role="dialog"
        aria-modal="true"
        aria-labelledby="unit-picker-title"
      >
        <div className="row-between">
          <div>
            <h2 id="unit-picker-title">{t.chooseUnitTitle}</h2>
            <p className="helper-text">{product.name}</p>
          </div>
          <button type="button" className="btn btn-text btn-sm" onClick={onClose}>
            {t.close}
          </button>
        </div>

        <p className="helper-text">{t.chooseUnitSubtitle}</p>

        <div className="stack-sm">
          {units.map((unit) => {
            const isSlotBusy = unavailableAssetIds.has(unit.id);
            const isAlreadyInCart = inCartAssetIds.has(unit.id);
            const canPick = unit.status === 'disponible' && !isSlotBusy && !isAlreadyInCart;
            const isSelected = selectedId === unit.id;

            return (
              <div
                key={unit.id}
                className="cart-item-row"
                style={{
                  borderColor: isSelected ? 'var(--color-primario)' : 'var(--color-borde)',
                }}
              >
                <div className="row-between">
                  <div className="stack-sm" style={{ gap: 'var(--espacio-1)' }}>
                    <strong>{unit.name}</strong>
                    {unit.serial_number && (
                      <span className="helper-text">S/N: {unit.serial_number}</span>
                    )}
                    {/* Rule D15: maintenance_note shown ONLY when status is 'mantenimiento' */}
                    {unit.status === 'mantenimiento' && unit.maintenance_note && (
                      <span className="helper-text" style={{ color: 'var(--estado-aviso)' }}>
                        <Wrench size={13} aria-hidden="true" /> {t.maintenancePrefix}{' '}
                        {unit.maintenance_note}
                      </span>
                    )}
                  </div>

                  <div className="row-wrap">
                    <InventoryStatusPill
                      status={isSlotBusy || isAlreadyInCart ? 'no_disponible' : unit.status}
                      lang={lang}
                      isAdmin={false}
                    />
                    <button
                      type="button"
                      className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                      disabled={!canPick}
                      onClick={() => setSelectedId(unit.id)}
                    >
                      {isSelected && <Check size={14} aria-hidden="true" />}
                      <span>{canPick ? (lang === 'es' ? 'Elegir' : 'Select') : t.unitStatusUnavailable}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="row-between">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            {t.cancel}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!selectedUnit}
            onClick={() => {
              if (selectedUnit) onSelectUnit(selectedUnit);
            }}
          >
            {t.addToReservation}
          </button>
        </div>
      </div>
    </div>
  );
}

