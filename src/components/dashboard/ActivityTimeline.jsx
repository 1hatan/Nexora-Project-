import React from 'react';
import { motion } from 'framer-motion';
import { Users, Briefcase, CreditCard, RefreshCw, Activity } from 'lucide-react';
import { formatDateTime } from '../../utils/format';

function getEntityMeta(entityType = '', action = '') {
  const type = String(entityType).toLowerCase();
  const act = String(action).toLowerCase();
  if (type === 'client' || act.includes('client')) {
    return { Icon: Users, color: '#2563EB', bg: 'var(--track-blue)' };
  }
  if (type === 'payment' || act.includes('payment')) {
    return { Icon: CreditCard, color: '#16A34A', bg: 'var(--track-green)' };
  }
  if (type === 'renewal' || act.includes('renew') || act.includes('extend')) {
    return { Icon: RefreshCw, color: '#F59E0B', bg: 'var(--track-amber)' };
  }
  if (type === 'project' || act.includes('project')) {
    return { Icon: Briefcase, color: '#8B5CF6', bg: 'var(--track-purple)' };
  }
  return { Icon: Activity, color: '#0EA5E9', bg: 'rgba(14, 165, 233, 0.14)' };
}

export default function ActivityTimeline({ items = [], loading = false }) {
  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton" style={{ height: 42, borderRadius: 10 }} />
        ))}
      </div>
    );
  }

  if (!items.length) {
    return <p className="cell-secondary">No recent workspace activity recorded yet.</p>;
  }

  return (
    <div className="nx-timeline" role="list">
      {items.map((item, idx) => {
        const meta = getEntityMeta(item.entity_type, item.action);
        const Icon = meta.Icon;
        return (
          <motion.div
            key={item.id ?? idx}
            role="listitem"
            className="nx-tl-item"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.32, delay: idx * 0.045, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="nx-tl-rail">
              <span
                className="nx-tl-node"
                style={{ background: meta.bg, color: meta.color }}
              >
                <Icon size={13} aria-hidden="true" />
              </span>
              {idx < items.length - 1 && <span className="nx-tl-line" aria-hidden="true" />}
            </div>
            <div className="nx-tl-content">
              <p className="nx-tl-desc">{item.description}</p>
              <div className="nx-tl-meta">
                {item.admin_name && <span>{item.admin_name}</span>}
                {item.admin_name && <span aria-hidden="true">·</span>}
                <span className="font-mono">{formatDateTime(item.created_at)}</span>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
