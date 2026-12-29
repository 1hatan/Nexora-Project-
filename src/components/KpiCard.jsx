import React from 'react';

export default function KpiCard({ label, value, subtitle, icon: Icon, accent = 'blue' }) {
  const palette = {
    blue: { bg: 'rgba(37, 99, 235, 0.16)', color: '#60A5FA' },
    cyan: { bg: 'rgba(56, 189, 248, 0.16)', color: '#38BDF8' },
    green: { bg: 'rgba(34, 197, 94, 0.16)', color: '#4ADE80' },
    amber: { bg: 'rgba(245, 158, 11, 0.16)', color: '#FBBF24' },
    red: { bg: 'rgba(239, 68, 68, 0.16)', color: '#F87171' },
    purple: { bg: 'rgba(168, 85, 247, 0.16)', color: '#C084FC' }
  }[accent] || { bg: 'rgba(37, 99, 235, 0.16)', color: '#60A5FA' };

  return (
    <div className="kpi-card">
      <div style={{ minWidth: 0 }}>
        <div className="kpi-label">{label}</div>
        <div className="kpi-value">{value}</div>
        {subtitle && <div className="kpi-sub">{subtitle}</div>}
      </div>
      {Icon && (
        <div className="kpi-icon" style={{ background: palette.bg, color: palette.color }}>
          <Icon size={21} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
