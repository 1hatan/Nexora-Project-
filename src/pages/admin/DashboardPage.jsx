import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users,
  FolderKanban,
  Briefcase,
  BellRing,
  IndianRupee,
  UserPlus,
  FolderPlus,
  CreditCard,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  CalendarDays
} from 'lucide-react';
import { dashboardApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Badge from '../../components/Badge';
import EmptyState from '../../components/EmptyState';
import { KpiSkeleton, TableSkeleton } from '../../components/LoadingSkeleton';
import ClientFormModal from '../../components/ClientFormModal';
import ProjectFormModal from '../../components/ProjectFormModal';
import PaymentFormModal from '../../components/PaymentFormModal';
import DashboardKpiCard from '../../components/dashboard/DashboardKpiCard';
import { RevenueOverviewChart, ServiceDistributionChart } from '../../components/dashboard/AnalyticsCharts';
import ActivityTimeline from '../../components/dashboard/ActivityTimeline';
import logoPng from '../../assets/nexora-logo.png';
import { formatCurrency, formatDate, formatDaysRemaining, formatMethodLabel } from '../../utils/format';

const BAR_THEMES = [
  { solid: '#2563EB', track: 'var(--track-blue)' },
  { solid: '#8B5CF6', track: 'var(--track-purple)' },
  { solid: '#EC4899', track: 'var(--track-pink)' },
  { solid: '#F59E0B', track: 'var(--track-amber)' },
  { solid: '#16A34A', track: 'var(--track-green)' }
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatHeaderDate() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
}

function getRenewalProgress(daysRemaining) {
  if (daysRemaining === null || daysRemaining === undefined) return { pct: 0, color: '#3B82F6' };
  if (daysRemaining < 0) return { pct: 100, color: '#EF4444' };
  if (daysRemaining === 0) return { pct: 96, color: '#F59E0B' };
  // Window of 30 days: closer to 0 means higher urgency fill
  const pct = Math.max(12, Math.min(95, Math.round(((30 - daysRemaining) / 30) * 100)));
  const color = daysRemaining <= 3 ? '#EF4444' : daysRemaining <= 7 ? '#F59E0B' : '#2563EB';
  return { pct, color };
}

function MiniDonut({ label, value = 0, color, delay = 0 }) {
  const safe = Math.max(0, Math.min(100, Number(value || 0)));
  const r = 20;
  const circ = 2 * Math.PI * r;
  const targetOffset = circ - (safe / 100) * circ;
  return (
    <div className="eff-ring-wrap">
      <svg width="54" height="54" viewBox="0 0 54 54" aria-label={`${label}: ${safe}%`}>
        <circle cx="27" cy="27" r={r} fill="none" stroke="var(--border)" strokeWidth="5.5" />
        <motion.circle
          cx="27"
          cy="27"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="5.5"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: targetOffset }}
          transition={{ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}
          strokeLinecap="round"
          transform="rotate(-90 27 27)"
        />
        <text
          x="27"
          y="31"
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fill="var(--text-primary)"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {safe}%
        </text>
      </svg>
      <span className="eff-ring-label">{label}</span>
    </div>
  );
}

const sectionVariants = {
  hidden: { opacity: 0, y: 16 },
  show: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.44, delay, ease: [0.16, 1, 0.3, 1] }
  })
};

export default function DashboardPage() {
  const { admin } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [clientModal, setClientModal] = useState(false);
  const [projectModal, setProjectModal] = useState(false);
  const [paymentModal, setPaymentModal] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardApi.get();
      setData(res.data);
    } catch (err) {
      if (err.status === 401) return;
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const kpis = data?.kpis || {};
  const eff = data?.efficiency || {};
  const projectsBoard = data?.projectsBoard || [];
  const timelineProjects = projectsBoard.slice(0, 5);
  const headerDate = useMemo(() => formatHeaderDate(), []);
  const greeting = useMemo(() => getGreeting(), []);

  // Derive genuine ratios strictly from real backend data (zero fake deltas)
  const totalClients = Number(kpis.totalClients || 0);
  const totalClientsAll = Number(kpis.totalClientsAll || 0);
  const totalProjects = Number(kpis.totalProjects || 0);
  const activeServices = Number(kpis.activeServices || 0);
  const upcomingRenewals = Number(kpis.upcomingRenewals || 0);
  const expiredServices = Number(kpis.expiredServices || 0);
  const totalRevenue = Number(kpis.totalRevenue || 0);
  const totalContracted = Number(kpis.totalContracted || 0);
  const pendingAmount = Number(kpis.pendingAmount || 0);

  const clientActivePct = totalClientsAll > 0 ? Math.round((totalClients / totalClientsAll) * 100) : 0;
  const activeSharePct = totalProjects > 0 ? Math.round((activeServices / totalProjects) * 100) : 0;
  const renewalSharePct = activeServices > 0 ? Math.round((upcomingRenewals / activeServices) * 100) : 0;
  const collectionPct = totalContracted > 0 ? Math.min(100, Math.round((totalRevenue / totalContracted) * 100)) : 0;
  const onTimePct = totalProjects > 0 ? Math.round(((totalProjects - expiredServices) / totalProjects) * 100) : 0;

  const kpiCards = [
    {
      id: 'clients',
      label: 'Total Clients',
      value: totalClients,
      subtitle: totalClientsAll > totalClients ? `${totalClientsAll - totalClients} archived` : 'Active accounts',
      icon: Users,
      accent: 'blue',
      deltaText: `${clientActivePct}% active`,
      deltaTone: clientActivePct >= 80 ? 'up' : 'neutral',
      onClick: () => navigate('/admin/clients')
    },
    {
      id: 'projects',
      label: 'Total Projects',
      value: totalProjects,
      subtitle: `${kpis.renewedServices ?? 0} renewed`,
      icon: FolderKanban,
      accent: 'cyan',
      deltaText: `${onTimePct}% on time`,
      deltaTone: onTimePct >= 85 ? 'up' : expiredServices > 0 ? 'warn' : 'neutral',
      onClick: () => navigate('/admin/projects')
    },
    {
      id: 'services',
      label: 'Active Services',
      value: activeServices,
      subtitle: `${expiredServices} expired`,
      icon: Briefcase,
      accent: 'purple',
      deltaText: `${activeSharePct}% of total`,
      deltaTone: expiredServices > 0 ? 'down' : 'up',
      onClick: () => navigate('/admin/projects')
    },
    {
      id: 'renewals',
      label: 'Upcoming Renewals',
      value: upcomingRenewals,
      subtitle: 'Due within 7 days',
      icon: BellRing,
      accent: 'amber',
      deltaText: upcomingRenewals > 0 ? `${renewalSharePct}% of active` : 'All clear',
      deltaTone: upcomingRenewals > 0 ? 'warn' : 'up',
      onClick: () => navigate('/admin/renewals')
    },
    {
      id: 'revenue',
      label: 'Total Revenue',
      value: totalRevenue,
      formatter: (v) => formatCurrency(v),
      subtitle: `${formatCurrency(pendingAmount)} pending`,
      icon: IndianRupee,
      accent: 'green',
      deltaText: `${collectionPct}% collected`,
      deltaTone: collectionPct >= 75 ? 'up' : 'neutral',
      compactValue: true,
      onClick: () => navigate('/admin/payments')
    }
  ];

  const stageColumns = [
    {
      key: 'active',
      title: 'Active',
      color: '#2563EB',
      icon: CheckCircle2,
      items: projectsBoard.filter((p) => p.display_status === 'active').slice(0, 3)
    },
    {
      key: 'upcoming',
      title: 'Upcoming',
      color: '#8B5CF6',
      icon: Clock,
      items: projectsBoard.filter((p) => p.display_status === 'upcoming').slice(0, 3)
    },
    {
      key: 'due_today',
      title: 'Due Today',
      color: '#F59E0B',
      icon: AlertTriangle,
      items: projectsBoard.filter((p) => p.display_status === 'due_today').slice(0, 3)
    },
    {
      key: 'expired_renewed',
      title: 'Expired / Renewed',
      color: '#EC4899',
      icon: XCircle,
      items: projectsBoard
        .filter((p) => p.display_status === 'expired' || p.display_status === 'renewed')
        .slice(0, 3)
    }
  ];

  const displayName =
    !admin?.full_name || admin.full_name.trim().toLowerCase() === 'system administrator'
      ? 'Admin'
      : admin.full_name.trim().split(/\s+/)[0];

  return (
    <div className="dash-ambient-wrap">
      <div className="nx-dash-stack">
        {/* Dynamic Personalized Dashboard Header (full width) */}
        <motion.div
          className="nx-dash-header"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="nx-dash-greet">
            <div className="nx-date-line">
              <CalendarDays size={13} aria-hidden="true" />
              <span>{greeting}</span>
              <span aria-hidden="true">·</span>
              <span>{headerDate}</span>
            </div>
            <h2>Welcome back, {displayName}!</h2>
            <p className="nx-header-summary">
              <span className="font-mono">{totalClients}</span> Clients
              <span aria-hidden="true"> · </span>
              <span className="font-mono">{totalProjects}</span> Projects
              <span aria-hidden="true"> · </span>
              <span className="font-mono">{upcomingRenewals}</span> Upcoming Renewals
            </p>
          </div>

          <div className="pill-actions">
            <motion.button
              type="button"
              className="pill-action-btn is-primary"
              whileHover={{ y: -1, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setClientModal(true)}
            >
              <UserPlus size={14} aria-hidden="true" /> Add Client
            </motion.button>
            <motion.button
              type="button"
              className="pill-action-btn"
              whileHover={{ y: -1, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setProjectModal(true)}
            >
              <FolderPlus size={14} aria-hidden="true" /> Add Project
            </motion.button>
            <motion.button
              type="button"
              className="pill-action-btn"
              whileHover={{ y: -1, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setPaymentModal(true)}
            >
              <CreditCard size={14} aria-hidden="true" /> Record Payment
            </motion.button>
            <motion.button
              type="button"
              className="pill-action-btn"
              whileHover={{ y: -1, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate('/admin/renewals')}
            >
              <RefreshCw size={14} aria-hidden="true" /> Renewals
            </motion.button>
          </div>
        </motion.div>

        {error && <div className="callout callout-warning">{error}</div>}

        {/* 5 Premium Animated KPI Cards (full width) */}
        {loading ? (
          <KpiSkeleton count={5} className="nx-kpi-grid" />
        ) : (
          <div className="nx-kpi-grid">
            {kpiCards.map((card, idx) => (
              <DashboardKpiCard key={card.id} {...card} index={idx} />
            ))}
          </div>
        )}

        <div className="dash-template">
          {/* ================= CENTER WORKSPACE ================= */}
          <div className="dash-main-col">

          {/* Enhanced Analytics Section: Revenue Area Chart + Service Donut Chart */}
          <div className="nx-analytics-grid">
            <RevenueOverviewChart initialData={data?.revenueOverview || []} loading={loading} />
            <ServiceDistributionChart data={data?.serviceDistribution || []} loading={loading} />
          </div>

          {/* Horizontal Gantt-Style Service Period Timeline */}
          <motion.div
            className="card timeline-card"
            variants={sectionVariants}
            initial="hidden"
            animate="show"
            custom={0.24}
          >
            <div className="card-header">
              <div>
                <h3 className="card-title">Service Period Timeline</h3>
                <p className="card-subtitle">Elapsed contract duration and progress across active client projects</p>
              </div>
              <Link to="/admin/projects" className="btn btn-ghost btn-sm">
                All Projects <ArrowRight size={14} />
              </Link>
            </div>

            {loading ? (
              <TableSkeleton rows={4} />
            ) : !timelineProjects.length ? (
              <EmptyState
                title="No active projects yet"
                description="Create your first client service to populate the progress timeline."
                actionLabel="+ Add Project"
                onAction={() => setProjectModal(true)}
              />
            ) : (
              <div>
                {timelineProjects.map((p, idx) => {
                  const palette = BAR_THEMES[idx % BAR_THEMES.length];
                  const initial = (p.organization_name || p.client_name || 'N').charAt(0).toUpperCase();
                  const barPct = Math.max(22, Math.min(100, Number(p.elapsed_pct || 0)));
                  return (
                    <motion.div
                      key={p.id}
                      className="timeline-row"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: 0.26 + idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <Link to={`/admin/projects/${p.id}`} className="timeline-meta">
                        <span className="timeline-dot-icon" style={{ background: palette.solid }}>
                          {initial}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div className="truncate" style={{ fontWeight: 600, fontSize: 13 }}>
                            {p.project_name}
                          </div>
                          <div className="cell-secondary truncate">
                            {p.organization_name || p.client_name}
                          </div>
                        </div>
                      </Link>

                      <div className="timeline-track" style={{ background: palette.track }}>
                        <motion.div
                          className="timeline-fill"
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 0.72, delay: 0.3 + idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                          style={{
                            width: `${barPct}%`,
                            background: palette.solid,
                            transformOrigin: 'left center'
                          }}
                        >
                          <span className="truncate">{p.service_category}</span>
                          <span className="font-mono">{p.elapsed_pct}%</span>
                        </motion.div>
                        {p.elapsed_pct < 74 && (
                          <span className="timeline-right-label">
                            {formatDaysRemaining(p.days_remaining)}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>

          {/* 4-Column Stage Board */}
          <motion.div
            className="kanban-grid"
            variants={sectionVariants}
            initial="hidden"
            animate="show"
            custom={0.3}
          >
            {stageColumns.map((col) => {
              const Icon = col.icon;
              return (
                <div key={col.key} className="kanban-col">
                  <div className="kanban-col-head">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Icon size={13} style={{ color: col.color }} aria-hidden="true" />
                      {col.title}
                    </span>
                    <span className="font-mono">{col.items.length}</span>
                  </div>

                  {col.items.length === 0 ? (
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', padding: '14px 8px', textAlign: 'center' }}>
                      No projects here
                    </div>
                  ) : (
                    col.items.map((item) => (
                      <motion.div
                        key={item.id}
                        whileHover={{ y: -2 }}
                        transition={{ duration: 0.16 }}
                      >
                        <Link to={`/admin/projects/${item.id}`} className="kanban-card">
                          <div className="kanban-card-top">
                            <span className="kanban-card-title truncate">{item.project_name}</span>
                          </div>
                          <div className="kanban-card-sub truncate">
                            {item.organization_name || item.client_name}
                          </div>
                          <div className="progress-track" style={{ height: 5, marginBottom: 8 }}>
                            <motion.div
                              className="progress-fill"
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: 1 }}
                              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                              style={{
                                width: `${item.billing_pct}%`,
                                background: col.color,
                                transformOrigin: 'left center'
                              }}
                            />
                          </div>
                          <div className="kanban-card-foot">
                            <span>{formatDate(item.renewal_date)}</span>
                            <span className="font-mono" style={{ fontWeight: 600 }}>
                              {item.billing_pct}% paid
                            </span>
                          </div>
                        </Link>
                      </motion.div>
                    ))
                  )}
                </div>
              );
            })}
          </motion.div>

          {/* Recent Payments Table */}
          <motion.div
            className="card"
            variants={sectionVariants}
            initial="hidden"
            animate="show"
            custom={0.34}
          >
            <div className="card-header">
              <div>
                <h3 className="card-title">Recent Payments</h3>
                <p className="card-subtitle">Latest client payment transactions and settlement statuses</p>
              </div>
              <Link to="/admin/payments" className="btn btn-ghost btn-sm">
                View All <ArrowRight size={14} />
              </Link>
            </div>
            {loading ? (
              <TableSkeleton rows={3} />
            ) : !data?.recentPayments?.length ? (
              <EmptyState
                title="No payments recorded yet"
                description="Log your first client payment to track revenue."
                actionLabel="+ Record Payment"
                onAction={() => setPaymentModal(true)}
              />
            ) : (
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Client</th>
                      <th>Project</th>
                      <th>Date</th>
                      <th>Method</th>
                      <th className="text-right">Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentPayments.map((p, idx) => (
                      <motion.tr
                        key={p.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: 0.36 + idx * 0.035 }}
                        className="nx-table-row"
                      >
                        <td className="font-mono">{p.payment_code}</td>
                        <td>{p.organization_name || p.client_name}</td>
                        <td>
                          <Link to={`/admin/projects/${p.project_id}`} style={{ color: 'var(--primary)', fontWeight: 500 }}>
                            {p.project_name}
                          </Link>
                        </td>
                        <td className="font-mono">{formatDate(p.payment_date)}</td>
                        <td>{formatMethodLabel(p.payment_method)}</td>
                        <td className="text-right font-mono" style={{ fontWeight: 600 }}>
                          {formatCurrency(p.amount)}
                        </td>
                        <td><Badge status={p.payment_status} /></td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        </div>

        {/* ================= RIGHT INSIGHTS PANEL ================= */}
        <aside className="dash-right-col" aria-label="Insights panel">
          {/* Profile Card with Exact NEXORA Logo */}
          <motion.div
            className="card profile-panel"
            variants={sectionVariants}
            initial="hidden"
            animate="show"
            custom={0.1}
          >
            <div className="profile-logo-ring">
              <img src={logoPng} alt="NEXORA" />
            </div>
            <h3 style={{ fontSize: 16.5 }}>{admin?.full_name || 'Administrator'}</h3>
            <p className="cell-secondary" style={{ marginTop: 2 }}>{admin?.email || 'admin@nexora.io'}</p>
            <p className="nx-brand-tagline">Manage Smarter · Grow Further</p>
          </motion.div>

          {/* Enhanced Upcoming Renewals Card */}
          <motion.div
            className="card"
            variants={sectionVariants}
            initial="hidden"
            animate="show"
            custom={0.16}
          >
            <div className="card-header" style={{ marginBottom: 12 }}>
              <h3 className="card-title" style={{ fontSize: 14.5 }}>Upcoming Renewals</h3>
              <Link to="/admin/renewals" className="nx-link-sm">
                View All <ArrowRight size={12} aria-hidden="true" />
              </Link>
            </div>
            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: 64, borderRadius: 12 }} />
                ))}
              </div>
            ) : !data?.upcomingRenewals?.length ? (
              <p className="cell-secondary">No urgent renewals in the next 30 days.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {data.upcomingRenewals.slice(0, 5).map((r, idx) => {
                  const prog = getRenewalProgress(r.days_remaining);
                  return (
                    <motion.div
                      key={r.id}
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: 0.2 + idx * 0.05 }}
                      whileHover={{ y: -2 }}
                    >
                      <Link to={`/admin/projects/${r.id}`} className="nx-renewal-item">
                        <div className="nx-renewal-top">
                          <div style={{ minWidth: 0 }}>
                            <div className="truncate" style={{ fontSize: 13, fontWeight: 600 }}>
                              {r.project_name}
                            </div>
                            <div className="cell-secondary truncate">
                              {r.organization_name || r.client_name} · {formatDate(r.renewal_date)}
                            </div>
                          </div>
                          <span className="nx-renewal-due font-mono" style={{ color: prog.color }}>
                            {r.days_remaining < 0
                              ? `${Math.abs(r.days_remaining)}d late`
                              : r.days_remaining === 0
                              ? 'Today'
                              : `${r.days_remaining}d left`}
                          </span>
                        </div>
                        <div className="nx-renewal-bar-wrap">
                          <div className="progress-track" style={{ height: 5 }}>
                            <motion.div
                              className="progress-fill"
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: 1 }}
                              transition={{ duration: 0.7, delay: 0.24 + idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                              style={{
                                width: `${prog.pct}%`,
                                background: prog.color,
                                transformOrigin: 'left center'
                              }}
                            />
                          </div>
                          <Badge status={r.display_status} />
                        </div>
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>

          {/* Efficiency — 4 Animated Mini Radial Rings */}
          <motion.div
            className="card"
            variants={sectionVariants}
            initial="hidden"
            animate="show"
            custom={0.22}
          >
            <div className="card-header" style={{ marginBottom: 14 }}>
              <h3 className="card-title" style={{ fontSize: 14.5 }}>Operational Health</h3>
            </div>
            <div className="eff-grid">
              <MiniDonut label="Active" value={eff.activePct} color="#2563EB" delay={0.26} />
              <MiniDonut label="Collected" value={eff.collectionPct} color="#8B5CF6" delay={0.32} />
              <MiniDonut label="On-Time" value={eff.onTimePct} color="#EC4899" delay={0.38} />
              <MiniDonut label="Settled" value={eff.paidProjectsPct} color="#F59E0B" delay={0.44} />
            </div>
          </motion.div>

          {/* Recent Activities Timeline */}
          <motion.div
            className="card"
            variants={sectionVariants}
            initial="hidden"
            animate="show"
            custom={0.28}
          >
            <div className="card-header" style={{ marginBottom: 14 }}>
              <h3 className="card-title" style={{ fontSize: 14.5 }}>Recent Activities</h3>
              <Link to="/admin/settings" className="nx-link-sm">
                Audit Log <ArrowRight size={12} aria-hidden="true" />
              </Link>
            </div>
            <ActivityTimeline items={(data?.recentActivities || []).slice(0, 6)} loading={loading} />
          </motion.div>
        </aside>
        </div>
      </div>

      <ClientFormModal isOpen={clientModal} onClose={() => setClientModal(false)} onSaved={loadDashboard} />
      <ProjectFormModal isOpen={projectModal} onClose={() => setProjectModal(false)} onSaved={loadDashboard} />
      <PaymentFormModal isOpen={paymentModal} onClose={() => setPaymentModal(false)} onSaved={loadDashboard} />
    </div>
  );
}
