import type { CSSProperties } from 'react';
import { translations } from '../i18n/translations';
import { getTodayQuitoDateStr, isWeekdayDateStr, QUITO_TIME_SLOTS } from '../lib/dateFormat';
import type { DurationType, Language } from '../types';

export interface ScheduleValue {
  pickupDate: string;
  pickupTime: string;
  returnDate: string;
  returnTime: string;
  durationType: DurationType;
}

interface ScheduleFieldsProps {
  lang: Language;
  idPrefix: string; // el carrito se monta dos veces (escritorio y hoja móvil): ids únicos
  value: ScheduleValue;
  onChange: (patch: Partial<ScheduleValue>) => void;
}

// Fecha, hora y duración: viven dentro del carrito (D6: lunes a viernes, 8:00–17:20)
export function ScheduleFields({ lang, idPrefix, value, onChange }: ScheduleFieldsProps) {
  const t = translations[lang];
  const todayStr = getTodayQuitoDateStr();
  const id = (name: string) => `${idPrefix}-${name}`;

  return (
    <fieldset className="cart-schedule">
      <legend className="etiqueta-fuerte">{t.scheduleTitle}</legend>
      <p className="helper-text">{t.scheduleHint}</p>

      <div className="cart-schedule-grid">
        <div className="field">
          <label className="field-label" htmlFor={id('pickup-date')}>
            {t.pickupDate}
          </label>
          <input
            id={id('pickup-date')}
            type="date"
            min={todayStr}
            className={`input num ${value.pickupDate && !isWeekdayDateStr(value.pickupDate) ? 'input-error' : ''}`}
            value={value.pickupDate}
            onChange={(e) => {
              const val = e.target.value;
              onChange(
                !value.returnDate || value.returnDate < val
                  ? { pickupDate: val, returnDate: val }
                  : { pickupDate: val }
              );
            }}
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor={id('pickup-time')}>
            {t.pickupTime}
          </label>
          <select
            id={id('pickup-time')}
            className="select num"
            value={value.pickupTime}
            onChange={(e) => onChange({ pickupTime: e.target.value })}
          >
            {QUITO_TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label className="field-label" htmlFor={id('return-date')}>
            {t.returnDate}
          </label>
          <input
            id={id('return-date')}
            type="date"
            min={value.pickupDate || todayStr}
            className={`input num ${value.returnDate && !isWeekdayDateStr(value.returnDate) ? 'input-error' : ''}`}
            value={value.returnDate}
            onChange={(e) => onChange({ returnDate: e.target.value })}
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor={id('return-time')}>
            {t.returnTime}
          </label>
          <select
            id={id('return-time')}
            className="select num"
            value={value.returnTime}
            onChange={(e) => onChange({ returnTime: e.target.value })}
          >
            {QUITO_TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </div>

        <div className="field cart-schedule-full">
          <span className="field-label" id={id('duration-label')}>
            {t.durationLabel}
          </span>
          <div
            className="seg-control"
            role="group"
            aria-labelledby={id('duration-label')}
            style={{ '--activo': value.durationType === 'durante_el_semestre' ? 1 : 0 } as CSSProperties}
          >
            {(
              [
                ['menos_de_un_mes', t.durationLessMonth],
                ['durante_el_semestre', t.durationSemester],
              ] as const
            ).map(([option, label]) => (
              <button
                key={option}
                type="button"
                aria-pressed={value.durationType === option}
                onClick={() => onChange({ durationType: option })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </fieldset>
  );
}
