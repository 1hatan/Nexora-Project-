import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Archive,
  IndianRupee,
  RotateCcw
} from 'lucide-react';

const STATUS_CONFIG = {
  active: { label: 'Active', cls: 'badge-green', Icon: CheckCircle2 },
  upcoming: { label: 'Upcoming', cls: 'badge-blue', Icon: Clock },
  due_today: { label: 'Due Today', cls: 'badge-amber', Icon: AlertTriangle },
  expired: { label: 'Expired', cls: 'badge-red', Icon: XCircle },
  renewed: { label: 'Renewed', cls: 'badge-purple', Icon: RefreshCw },
  archived: { label: 'Archived', cls: 'badge-slate', Icon: Archive },
  paid: { label: 'Paid', cls: 'badge-green', Icon: CheckCircle2 },
  partial: { label: 'Partial', cls: 'badge-blue', Icon: IndianRupee },
  pending: { label: 'Pending', cls: 'badge-amber', Icon: Clock },
  refunded: { label: 'Refunded', cls: 'badge-red', Icon: RotateCcw },
  unpaid: { label: 'Unpaid', cls: 'badge-red', Icon: XCircle }
};

export default function Badge({ status, label }) {
  const cfg = STATUS_CONFIG[status] || { label: label || status || 'Unknown', cls: 'badge-slate', Icon: null };
  const Icon = cfg.Icon;
  return (
    <span className={`badge ${cfg.cls}`}>
      {Icon && <Icon size={12} aria-hidden="true" />}
      <span>{label || cfg.label}</span>
    </span>
  );
}
