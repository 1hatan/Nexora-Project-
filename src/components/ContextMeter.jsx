import React, { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import './ContextMeter.css';

function buildPalette(primary) {
  return [primary || '#38BDF8', '#2563EB', '#22C55E', '#F59E0B', '#A855F7', '#EC4899'];
}

export default function ContextMeter({
  title = 'Context Meter',
  limit = 100,
  segments = 48,
  defaultOpen = true,
  showRemaining = true,
  surfaceColor = '#18181b',
  color = '#38BDF8',
  duration = 360,
  width = 320,
  radius = 22,
  items = [],
  unit = ''
}) {
  const [open, setOpen] = useState(Boolean(defaultOpen));
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const safeLimit = Math.max(1, Number(limit) || 100);
  const safeSegments = Math.max(8, Math.min(96, Math.round(Number(segments) || 48)));
  const palette = useMemo(() => buildPalette(color), [color]);

  const { used, remaining, usedPct, segmentColors } = useMemo(() => {
    const totalUsed = items.reduce((sum, item) => sum + Math.max(0, Number(item.tokens) || 0), 0);
    const rem = Math.max(0, safeLimit - totalUsed);
    const pct = Math.min(100, Math.round((totalUsed / safeLimit) * 100));

    const segs = [];
    items.forEach((item, idx) => {
      const val = Math.max(0, Number(item.tokens) || 0);
      const count = Math.round((val / safeLimit) * safeSegments);
      const segColor = item.color || palette[idx % palette.length];
      for (let i = 0; i < count && segs.length < safeSegments; i += 1) {
        segs.push({ idx, color: segColor });
      }
    });
    while (segs.length < safeSegments) {
      segs.push({ idx: -1, color: null });
    }

    return {
      used: totalUsed,
      remaining: rem,
      usedPct: pct,
      segmentColors: segs
    };
  }, [items, safeLimit, safeSegments, palette]);

  const formatNum = (n) => (unit ? `${n}${unit}` : String(n));

  return (
    <section
      className="cm-card"
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        borderRadius: `${radius}px`,
        backgroundColor: surfaceColor,
        '--cm-accent': color,
        '--cm-duration': `${duration}ms`
      }}
      aria-label={title}
    >
      <button
        type="button"
        className="cm-header"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="cm-title-wrap">
          <span className="cm-title">{title}</span>
          <span className="cm-meta">
            {formatNum(used)} / {formatNum(safeLimit)} used
          </span>
        </span>

        <span className="cm-header-right">
          <span className="cm-pct">{usedPct}%</span>
          <ChevronDown
            size={16}
            className={`cm-chevron ${open ? 'cm-chevron--open' : ''}`}
            aria-hidden="true"
          />
        </span>
      </button>

      <div className="cm-meter-wrap">
        <div
          className="cm-segments"
          role="progressbar"
          aria-valuenow={used}
          aria-valuemin={0}
          aria-valuemax={safeLimit}
          aria-label={`${title}: ${usedPct}% used`}
        >
          {segmentColors.map((seg, i) => {
            const isDim = hoveredIdx !== null && seg.idx !== hoveredIdx;
            const isActive = hoveredIdx !== null && seg.idx === hoveredIdx;
            return (
              <span
                key={i}
                className={[
                  'cm-segment',
                  isDim ? 'cm-segment--dim' : '',
                  isActive ? 'cm-segment--active' : ''
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={seg.color ? { backgroundColor: seg.color } : undefined}
                onMouseEnter={() => {
                  if (seg.idx >= 0) setHoveredIdx(seg.idx);
                }}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            );
          })}
        </div>
      </div>

      <div className={`cm-collapse ${open ? 'cm-collapse--open' : ''}`}>
        <div className="cm-collapse-inner">
          <div className="cm-list">
            {items.map((item, idx) => {
              const val = Math.max(0, Number(item.tokens) || 0);
              const itemPct = Math.round((val / safeLimit) * 100);
              const itemColor = item.color || palette[idx % palette.length];
              const isActive = hoveredIdx === idx;
              const isDim = hoveredIdx !== null && hoveredIdx !== idx;
              return (
                <div
                  key={item.label}
                  className={[
                    'cm-row',
                    isActive ? 'cm-row--active' : '',
                    isDim ? 'cm-row--dim' : ''
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <span className="cm-row-left">
                    <span className="cm-dot" style={{ backgroundColor: itemColor }} aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="cm-row-right">
                    <span className="cm-row-value">{formatNum(val)}</span>
                    <span className="cm-row-pct">{itemPct}%</span>
                  </span>
                </div>
              );
            })}

            {showRemaining && (
              <div
                className={`cm-row cm-remaining ${hoveredIdx === -1 ? 'cm-row--active' : ''}`}
                onMouseEnter={() => setHoveredIdx(-1)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <span className="cm-row-left">
                  <span
                    className="cm-dot"
                    style={{ backgroundColor: 'rgba(255, 255, 255, 0.22)' }}
                    aria-hidden="true"
                  />
                  <span>Remaining</span>
                </span>
                <span className="cm-row-right">
                  <span className="cm-row-value">{formatNum(remaining)}</span>
                  <span className="cm-row-pct">{Math.round((remaining / safeLimit) * 100)}%</span>
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
