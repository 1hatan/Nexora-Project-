import React from 'react';

export function Skeleton({ height = 18, width = '100%', style = {} }) {
  return <div className="skeleton" style={{ height, width, ...style }} />;
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '8px 0' }}>
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} height={46} />
      ))}
    </div>
  );
}

export function KpiSkeleton({ count = 5, className = 'kpi-grid' }) {
  return (
    <div className={className}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card" style={{ padding: 20, minHeight: 132 }}>
          <Skeleton width="55%" height={14} />
          <Skeleton width="42%" height={28} style={{ marginTop: 14 }} />
          <Skeleton width="65%" height={12} style={{ marginTop: 10 }} />
        </div>
      ))}
    </div>
  );
}
