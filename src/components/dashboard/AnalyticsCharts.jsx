import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Sector
} from 'recharts';
import { TrendingUp, PieChart as PieIcon, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { reportsApi } from '../../services/api';
import { formatCurrency } from '../../utils/format';

const RANGE_OPTIONS = [
  { key: '3m', label: '3M', months: 3 },
  { key: '6m', label: '6M', months: 6 },
  { key: '1y', label: '1Y', months: 12 },
  { key: 'all', label: 'All', months: null }
];

const DONUT_COLORS = ['#2563EB', '#0EA5E9', '#8B5CF6', '#EC4899', '#F59E0B', '#16A34A', '#6366F1', '#14B8A6'];

function subtractMonthsISO(months) {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  return d.toISOString().slice(0, 10);
}

function RevenueTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const collected = payload.find((p) => p.dataKey === 'revenue')?.value ?? 0;
  const pending = payload.find((p) => p.dataKey === 'pending')?.value ?? 0;
  return (
    <motion.div
      initial={{ opacity: 0, y: 6, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className="nx-chart-tooltip"
    >
      <div className="nx-chart-tooltip-title">{label}</div>
      <div className="nx-chart-tooltip-row">
        <span className="nx-swatch" style={{ background: '#2563EB' }} />
        <span>Collected</span>
        <strong className="font-mono">{formatCurrency(collected)}</strong>
      </div>
      <div className="nx-chart-tooltip-row">
        <span className="nx-swatch" style={{ background: '#F59E0B' }} />
        <span>Pending</span>
        <strong className="font-mono">{formatCurrency(pending)}</strong>
      </div>
    </motion.div>
  );
}

function DonutTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const entry = payload[0]?.payload;
  if (!entry) return null;
  return (
    <div className="nx-chart-tooltip">
      <div className="nx-chart-tooltip-title">{entry.category}</div>
      <div className="nx-chart-tooltip-row">
        <span className="nx-swatch" style={{ background: entry._color }} />
        <span>Projects</span>
        <strong className="font-mono">{entry.count}</strong>
      </div>
      <div className="nx-chart-tooltip-row">
        <span style={{ width: 8 }} />
        <span>Value</span>
        <strong className="font-mono">{formatCurrency(entry.value)}</strong>
      </div>
    </div>
  );
}

function renderActiveSlice(props) {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius - 2}
        outerRadius={outerRadius + 6}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        cornerRadius={8}
      />
    </g>
  );
}

export function RevenueOverviewChart({ initialData = [], loading = false }) {
  const [range, setRange] = useState('6m');
  const [series, setSeries] = useState([]);
  const [fetching, setFetching] = useState(false);

  const normalizedInitial = useMemo(
    () =>
      (initialData || []).map((item) => ({
        key: item.month_key,
        label: item.month_label,
        revenue: Number(item.revenue || 0),
        pending: Number(item.pending || 0)
      })),
    [initialData]
  );

  useEffect(() => {
    if (range === '6m') {
      setSeries(normalizedInitial);
      return;
    }

    let cancelled = false;
    const opt = RANGE_OPTIONS.find((o) => o.key === range);
    const params = opt?.months ? { startDate: subtractMonthsISO(opt.months) } : {};

    setFetching(true);
    reportsApi
      .revenue(params)
      .then((res) => {
        if (cancelled) return;
        const rows = (res.data?.monthly || []).map((m) => ({
          key: m.period,
          label: m.label,
          revenue: Number(m.collected || 0),
          pending: Number(m.pending || 0)
        }));
        setSeries(rows);
      })
      .catch(() => {
        if (!cancelled) setSeries(normalizedInitial);
      })
      .finally(() => {
        if (!cancelled) setFetching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [range, normalizedInitial]);

  const totals = useMemo(
    () =>
      series.reduce(
        (acc, r) => ({
          revenue: acc.revenue + r.revenue,
          pending: acc.pending + r.pending
        }),
        { revenue: 0, pending: 0 }
      ),
    [series]
  );

  return (
    <motion.div
      className="card nx-analytics-card"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="card-header" style={{ marginBottom: 14 }}>
        <div>
          <div className="nx-card-title-row">
            <TrendingUp size={16} className="nx-title-icon" aria-hidden="true" />
            <h3 className="card-title">Revenue Overview</h3>
          </div>
          <p className="card-subtitle">
            <span className="font-mono" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              {formatCurrency(totals.revenue)}
            </span>{' '}
            collected
            {totals.pending > 0 && (
              <>
                {' · '}
                <span className="font-mono">{formatCurrency(totals.pending)}</span> pending
              </>
            )}
          </p>
        </div>

        <div className="nx-segmented" role="tablist" aria-label="Revenue date range">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              role="tab"
              aria-selected={range === opt.key}
              onClick={() => setRange(opt.key)}
              className={`nx-seg-btn ${range === opt.key ? 'active' : ''}`}
            >
              {range === opt.key && (
                <motion.span
                  layoutId="rev-range-pill"
                  className="nx-seg-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                />
              )}
              <span className="nx-seg-label">{opt.label}</span>
            </button>
          ))}
        </div>
      </div>

      {loading || fetching ? (
        <div className="skeleton" style={{ height: 248, borderRadius: 14 }} />
      ) : !series.length ? (
        <div className="nx-chart-empty">
          <p className="cell-secondary">No payment transactions recorded in this date range.</p>
          <Link to="/admin/payments" className="btn btn-secondary btn-sm">
            Record Payment <ArrowRight size={13} />
          </Link>
        </div>
      ) : (
        <div style={{ width: '100%', height: 248 }}>
          <ResponsiveContainer>
            <AreaChart data={series} margin={{ top: 10, right: 12, left: 0, bottom: 2 }}>
              <defs>
                <linearGradient id="nxRevGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                  <stop offset="55%" stopColor="#0EA5E9" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="nxPendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                fontSize={11.5}
                stroke="var(--text-secondary)"
                dy={6}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                fontSize={11}
                stroke="var(--text-secondary)"
                width={52}
                tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : `₹${v}`)}
              />
              <Tooltip content={<RevenueTooltip />} cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1, strokeDasharray: '4 4' }} />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Collected"
                stroke="#2563EB"
                strokeWidth={2.5}
                fill="url(#nxRevGrad)"
                animationDuration={750}
                activeDot={{ r: 6, fill: '#2563EB', stroke: 'var(--bg-card)', strokeWidth: 2.5 }}
                dot={{ r: 3, fill: '#2563EB', strokeWidth: 0 }}
              />
              <Area
                type="monotone"
                dataKey="pending"
                name="Pending"
                stroke="#F59E0B"
                strokeWidth={2}
                strokeDasharray="5 4"
                fill="url(#nxPendGrad)"
                animationDuration={850}
                activeDot={{ r: 5, fill: '#F59E0B', stroke: 'var(--bg-card)', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </motion.div>
  );
}

export function ServiceDistributionChart({ data = [], loading = false }) {
  const [activeIndex, setActiveIndex] = useState(null);

  const enriched = useMemo(
    () =>
      (data || []).map((item, idx) => ({
        ...item,
        count: Number(item.count || 0),
        value: Number(item.value || 0),
        _color: DONUT_COLORS[idx % DONUT_COLORS.length]
      })),
    [data]
  );

  const totalCount = useMemo(() => enriched.reduce((s, r) => s + r.count, 0), [enriched]);
  const activeItem = activeIndex !== null ? enriched[activeIndex] : null;

  return (
    <motion.div
      className="card nx-analytics-card"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="card-header" style={{ marginBottom: 10 }}>
        <div>
          <div className="nx-card-title-row">
            <PieIcon size={16} className="nx-title-icon" aria-hidden="true" />
            <h3 className="card-title">Service Distribution</h3>
          </div>
          <p className="card-subtitle">Active projects grouped by category</p>
        </div>
        <Link to="/admin/reports" className="btn btn-ghost btn-sm">
          Report <ArrowRight size={13} />
        </Link>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 248, borderRadius: 14 }} />
      ) : !enriched.length ? (
        <div className="nx-chart-empty">
          <p className="cell-secondary">Add projects to visualize category distribution.</p>
          <Link to="/admin/projects" className="btn btn-secondary btn-sm">
            Go to Projects <ArrowRight size={13} />
          </Link>
        </div>
      ) : (
        <div className="nx-donut-layout">
          <div className="nx-donut-wrap">
            <ResponsiveContainer width="100%" height={188}>
              <PieChart>
                <Pie
                  data={enriched}
                  dataKey="count"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={78}
                  paddingAngle={3}
                  cornerRadius={6}
                  activeIndex={activeIndex ?? undefined}
                  activeShape={renderActiveSlice}
                  onMouseEnter={(_, idx) => setActiveIndex(idx)}
                  onMouseLeave={() => setActiveIndex(null)}
                  animationDuration={750}
                >
                  {enriched.map((entry) => (
                    <Cell key={entry.category} fill={entry._color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip content={<DonutTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="nx-donut-center" aria-live="polite">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeItem ? activeItem.category : 'total'}
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.16 }}
                  className="nx-donut-center-inner"
                >
                  <div className="nx-donut-num font-mono">
                    {activeItem ? activeItem.count : totalCount}
                  </div>
                  <div className="nx-donut-cap truncate">
                    {activeItem ? activeItem.category.split(' ')[0] : 'Services'}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div className="nx-donut-legend">
            {enriched.slice(0, 6).map((entry, idx) => {
              const pct = totalCount > 0 ? Math.round((entry.count / totalCount) * 100) : 0;
              const isActive = activeIndex === idx;
              return (
                <button
                  key={entry.category}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseLeave={() => setActiveIndex(null)}
                  onFocus={() => setActiveIndex(idx)}
                  onBlur={() => setActiveIndex(null)}
                  className={`nx-legend-row ${isActive ? 'is-active' : ''}`}
                >
                  <span className="nx-swatch" style={{ background: entry._color }} />
                  <span className="nx-legend-name truncate">{entry.category}</span>
                  <span className="nx-legend-val font-mono">{pct}%</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </motion.div>
  );
}
