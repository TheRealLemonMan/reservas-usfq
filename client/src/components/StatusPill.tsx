import {
  AlertTriangle,
  Ban,
  Check,
  CheckCheck,
  Clock,
  ClockAlert,
  Package,
  Wrench,
  X,
} from 'lucide-react';
import { translations } from '../i18n/translations';
import type { InventoryStatus, Language, ReservationStatus } from '../types';

export function ReservationStatusPill({
  status,
  lang,
}: {
  status: ReservationStatus;
  lang: Language;
}) {
  const label = translations[lang].reservationStatuses[status] || status;

  switch (status) {
    case 'en_revision':
      return (
        <span className="pill pill-aviso">
          <Clock size={14} aria-hidden="true" />
          {label}
        </span>
      );
    case 'aprobada':
      return (
        <span className="pill pill-ok">
          <Check size={14} aria-hidden="true" />
          {label}
        </span>
      );
    case 'rechazada':
      return (
        <span className="pill pill-error">
          <X size={14} aria-hidden="true" />
          {label}
        </span>
      );
    case 'retirada':
      return (
        <span className="pill pill-info">
          <Package size={14} aria-hidden="true" />
          {label}
        </span>
      );
    case 'devuelta':
      return (
        <span className="pill pill-neutro">
          <CheckCheck size={14} aria-hidden="true" />
          {label}
        </span>
      );
    case 'cancelada':
      return (
        <span className="pill pill-neutro">
          <Ban size={14} aria-hidden="true" />
          {label}
        </span>
      );
    case 'vencida':
      return (
        <span className="pill pill-neutro">
          <ClockAlert size={14} aria-hidden="true" />
          {label}
        </span>
      );
    case 'devolucion_tardia':
      return (
        <span className="pill pill-error-solid">
          <AlertTriangle size={14} aria-hidden="true" />
          {label}
        </span>
      );
    default:
      return <span className="pill pill-neutro">{label}</span>;
  }
}

export function InventoryStatusPill({
  status,
  lang,
  isAdmin = false,
}: {
  status: InventoryStatus;
  lang: Language;
  isAdmin?: boolean;
}) {
  // Rules D14-D15: Students/professors only ever see 'disponible' or 'no_disponible'
  const visibleStatus: InventoryStatus = isAdmin
    ? status
    : status === 'disponible'
      ? 'disponible'
      : 'no_disponible';

  const label = translations[lang].inventoryStatuses[visibleStatus] || visibleStatus;

  switch (visibleStatus) {
    case 'disponible':
      return (
        <span className="pill pill-ok">
          <Check size={14} aria-hidden="true" />
          {label}
        </span>
      );
    case 'mantenimiento':
      return (
        <span className="pill pill-aviso">
          <Wrench size={14} aria-hidden="true" />
          {label}
        </span>
      );
    case 'danado':
      return (
        <span className="pill pill-error">
          <AlertTriangle size={14} aria-hidden="true" />
          {label}
        </span>
      );
    case 'extraviado':
      return (
        <span className="pill pill-extraviado">
          <Ban size={14} aria-hidden="true" />
          {label}
        </span>
      );
    default:
      return (
        <span className="pill pill-neutro">
          <Ban size={14} aria-hidden="true" />
          {label}
        </span>
      );
  }
}

