import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import AnimatedNumber from './AnimatedNumber';

const ACCENTS = {
  blue: {
    color: '#2563EB',
    soft: 'var(--track-blue)',
    glow: 'rgba(37, 99, 235, 0.22)',
    line: 'linear-gradient(90deg, #2563EB, #0EA5E9)'
  },
  cyan: {
    color: '#0EA5E9',
    soft: 'rgba(14, 165, 233, 0.14)',
    glow: 'rgba(14, 165, 233, 0.22)',
    line: 'linear-gradient(90deg, #0EA5E9, #38BDF8)'
  },
  purple: {
    color: '#8B5CF6',
    soft: 'var(--track-purple)',
    glow: 'rgba(139, 92, 246, 0.22)',
    line: 'linear-gradient(90deg, #8B5CF6, #6366F1)'
  },
  amber: {
    color: '#F59E0B',
    soft: 'var(--track-amber)',
    glow: 'rgba(245, 158, 11, 0.22)',
    line: 'linear-gradient(90deg, #F59E0B, #FBBF24)'
  },
  green: {
    color: '#16A34A',
    soft: 'var(--track-green)',
    glow: 'rgba(22, 163, 74, 0.22)',
    line: 'linear-gradient(90deg, #16A34A, #22C55E)'
  },
  red: {
    color: '#EF4444',
    soft: 'rgba(239, 68, 68, 0.14)',
    glow: 'rgba(239, 68, 68, 0.22)',
    line: 'linear-gradient(90deg, #EF4444, #F87171)'
  }
};

export default function DashboardKpiCard({
  label,
  value = 0,
  formatter,
  subtitle,
  icon: Icon,
  accent = 'blue',
  deltaText,
  deltaTone = 'neutral', // 'up' | 'down' | 'warn' | 'neutral'
  onClick,
  index = 0,
  compactValue = false
}) {
  const palette = ACCENTS[accent] || ACCENTS.blue;
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false });

  const DeltaIcon = deltaTone === 'up' ? ArrowUpRight : deltaTone === 'down' ? ArrowDownRight : Minus;
  const deltaColor =
    deltaTone === 'up'
      ? 'var(--success)'
      : deltaTone === 'down'
      ? 'var(--danger)'
      : deltaTone === 'warn'
      ? 'var(--warning)'
      : 'var(--text-secondary)';

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setSpot({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true
    });
  };

  return (
    <motion.button
      type="button"
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={() => setSpot((s) => ({ ...s, active: false }))}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.42,
        delay: index * 0.055,
        ease: [0.16, 1, 0.3, 1]
      }}
      whileHover={{ y: -3, scale: 1.012 }}
      whileTap={{ scale: 0.99 }}
      className="nx-kpi-card"
      style={{
        '--kpi-accent-line': palette.line,
        '--kpi-glow': palette.glow,
        '--spot-x': `${spot.x}%`,
        '--spot-y': `${spot.y}%`,
        '--spot-opacity': spot.active ? 1 : 0
      }}
    >
      <span className="nx-kpi-spotlight" aria-hidden="true" />
      <span className="nx-kpi-topline" aria-hidden="true" />

      <div className="nx-kpi-head">
        <span className="nx-kpi-label">{label}</span>
        {Icon && (
          <motion.span
            className="nx-kpi-icon"
            style={{ background: palette.soft, color: palette.color }}
            whileHover={{ rotate: -6, scale: 1.08 }}
            transition={{ type: 'spring', stiffness: 420, damping: 20 }}
          >
            <Icon size={18} aria-hidden="true" />
          </motion.span>
        )}
      </div>

      <div className="nx-kpi-body">
        <div className={`nx-kpi-value font-mono ${compactValue ? 'is-compact' : ''}`}>
          <AnimatedNumber value={value} formatter={formatter} />
        </div>
        <div className="nx-kpi-foot">
          {deltaText && (
            <span className="nx-kpi-delta" style={{ color: deltaColor }}>
              <DeltaIcon size={13} aria-hidden="true" />
              <span>{deltaText}</span>
            </span>
          )}
          {subtitle && (
            <>
              {deltaText && <span className="nx-kpi-sep" aria-hidden="true">·</span>}
              <span className="nx-kpi-sub truncate">{subtitle}</span>
            </>
          )}
        </div>
      </div>
    </motion.button>
  );
}
