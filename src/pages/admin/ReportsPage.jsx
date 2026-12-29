import React, { useState, useEffect, useCallback } from 'react';
import { Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { reportsApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import KpiCard from '../../components/KpiCard';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { formatCurrency, formatDate, formatDaysRemaining, formatMethodLabel, exportToCsv } from '../../utils/format';

const REPORT_TABS = [
  { key: 'revenue', label: 'Revenue & Payments' },
  { key: 'services', label: 'Service Distribution' },
  { key: 'clients', label: 'Clients Report' },
  { key: 'projects', label: 'Projects Report' },
  { key: 'upcoming', label: 'Upcoming Renewals' },
  { key: 'expired', label: 'Expired Services' }
];

export default function ReportsPage() {
  const toast = useToast();
  const [tab, setTab] = useState('revenue');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);

  const [revData, setRevData] = useState(null);
  const [srvData, setSrvData] = useState(null);
  const [renData, setRenData] = useState(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const range = {};
      if (startDate) range.startDate = startDate;
      if (endDate) range.endDate = endDate;
      const [rev, srv, ren] = await Promise.all([
        reportsApi.revenue(range),
        reportsApi.services(),
        reportsApi.renewals(range)
      ]);
      setRevData(rev.data);
      setSrvData(srv.data);
      setRenData(ren.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, toast]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleDownload = () => {
    if (tab === 'revenue' && revData?.payments?.length) {
      exportToCsv('nexora-revenue-payments-report.csv', revData.payments);
    } else if (tab === 'services' && srvData?.categories?.length) {
      exportToCsv('nexora-service-distribution-report.csv', srvData.categories);
    } else if (tab === 'clients' && srvData?.clients?.length) {
      exportToCsv('nexora-clients-report.csv', srvData.clients);
    } else if (tab === 'projects' && srvData?.projects?.length) {
      exportToCsv('nexora-projects-report.csv', srvData.projects);
    } else if (tab === 'upcoming' && renData?.upcoming?.length) {
      exportToCsv('nexora-upcoming-renewals-report.csv', renData.upcoming);
    } else if (tab === 'expired' && renData?.expired?.length) {
      exportToCsv('nexora-expired-services-report.csv', renData.expired);
    } else {
      toast.info('No rows available to export for this report.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Reports & Analytics</h2>
          <p>Filter real-time operational data and download CSV reports for accounting and review.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input type="date" className="form-control" style={{ width: 'auto', minHeight: 38 }} aria-label="Filter start date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          <input type="date" className="form-control" style={{ width: 'auto', minHeight: 38 }} aria-label="Filter end date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          {(startDate || endDate) && (
            <Button variant="ghost" size="sm" onClick={() => { setStartDate(''); setEndDate(''); }}>
              Clear
            </Button>
          )}
          <Button variant="primary" icon={Download} onClick={handleDownload}>
            Download CSV
          </Button>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {REPORT_TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={tab === t.key}
            className={`tab-btn ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card"><TableSkeleton rows={6} /></div>
      ) : (
        <>
          {tab === 'revenue' && (
            <div>
              <div className="kpi-grid">
                <KpiCard label="Total Collected" value={formatCurrency(revData?.totals?.totalCollected || 0)} accent="green" />
                <KpiCard label="Pending Amount" value={formatCurrency(revData?.totals?.totalPending || 0)} accent="amber" />
                <KpiCard label="Transactions" value={revData?.totals?.totalTransactions || 0} accent="blue" />
              </div>

              <div className="card" style={{ marginBottom: 20 }}>
                <h3 className="card-title" style={{ marginBottom: 14 }}>Monthly Revenue vs Pending</h3>
                {!revData?.monthly?.length ? (
                  <EmptyState title="No revenue entries" description="Adjust date filters or record a payment." />
                ) : (
                  <div style={{ width: '100%', height: 280 }}>
                    <ResponsiveContainer>
                      <BarChart data={revData.monthly}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                        <XAxis dataKey="label" stroke="#94A3B8" fontSize={12} />
                        <YAxis stroke="#94A3B8" fontSize={12} />
                        <Tooltip contentStyle={{ background: '#111B2E', border: '1px solid rgba(148,163,184,0.28)', borderRadius: 10 }} formatter={(v) => formatCurrency(v)} />
                        <Legend />
                        <Bar dataKey="collected" name="Collected" fill="#38BDF8" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="pending" name="Pending" fill="#F59E0B" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="card">
                <h3 className="card-title" style={{ marginBottom: 14 }}>Payment Ledger</h3>
                {!revData?.payments?.length ? (
                  <EmptyState title="No payments in selected range" description="Try widening your date filter." />
                ) : (
                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Payment ID</th>
                          <th>Client</th>
                          <th>Project</th>
                          <th>Date</th>
                          <th>Method</th>
                          <th className="text-right">Amount</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {revData.payments.map((p) => (
                          <tr key={p.payment_code}>
                            <td className="font-mono">{p.payment_code}</td>
                            <td>{p.organization_name || p.client_name}</td>
                            <td>{p.project_name}</td>
                            <td>{formatDate(p.payment_date)}</td>
                            <td>{formatMethodLabel(p.payment_method)}</td>
                            <td className="text-right font-mono">{formatCurrency(p.amount)}</td>
                            <td><Badge status={p.payment_status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'services' && (
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 16 }}>Service Category Distribution</h3>
              <div style={{ width: '100%', height: 280, marginBottom: 20 }}>
                <ResponsiveContainer>
                  <BarChart data={srvData?.categories || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="category" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={12} />
                    <Tooltip contentStyle={{ background: '#111B2E', border: '1px solid rgba(148,163,184,0.28)', borderRadius: 10 }} />
                    <Legend />
                    <Bar dataKey="active_projects" name="Active" fill="#22C55E" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="expired_projects" name="Expired" fill="#EF4444" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Service Category</th>
                      <th>Total Projects</th>
                      <th>Active</th>
                      <th>Expired</th>
                      <th className="text-right">Contracted Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(srvData?.categories || []).map((c) => (
                      <tr key={c.id}>
                        <td className="cell-primary">{c.category}</td>
                        <td>{c.total_projects}</td>
                        <td className="text-success">{c.active_projects}</td>
                        <td className="text-danger">{c.expired_projects}</td>
                        <td className="text-right font-mono">{formatCurrency(c.contracted_value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'clients' && (
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 14 }}>Clients Summary Report ({srvData?.clients?.length || 0})</h3>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Client</th>
                      <th>Organization</th>
                      <th>Email</th>
                      <th>Projects</th>
                      <th className="text-right">Total Paid</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(srvData?.clients || []).map((c) => (
                      <tr key={c.client_code}>
                        <td className="font-mono">{c.client_code}</td>
                        <td className="cell-primary">{c.client_name}</td>
                        <td>{c.organization_name || '—'}</td>
                        <td>{c.email}</td>
                        <td>{c.project_count}</td>
                        <td className="text-right font-mono">{formatCurrency(c.total_paid)}</td>
                        <td><Badge status={c.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'projects' && (
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: 14 }}>Projects Report ({srvData?.projects?.length || 0})</h3>
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Project</th>
                      <th>Client</th>
                      <th>Category</th>
                      <th>Start</th>
                      <th>Renewal</th>
                      <th className="text-right">Price</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(srvData?.projects || []).map((p) => (
                      <tr key={p.project_code}>
                        <td className="font-mono">{p.project_code}</td>
                        <td className="cell-primary">{p.project_name}</td>
                        <td>{p.organization_name || p.client_name}</td>
                        <td>{p.service_category}</td>
                        <td>{formatDate(p.start_date)}</td>
                        <td>{formatDate(p.renewal_date)}</td>
                        <td className="text-right font-mono">{formatCurrency(p.renewal_price, p.currency)}</td>
                        <td><Badge status={p.service_status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(tab === 'upcoming' || tab === 'expired') && (
            <div>
              <div className="kpi-grid">
                <KpiCard label="Upcoming / Due Today" value={renData?.summary?.upcomingCount || 0} subtitle={formatCurrency(renData?.summary?.upcomingValue || 0)} accent="blue" />
                <KpiCard label="Expired Services" value={renData?.summary?.expiredCount || 0} subtitle={formatCurrency(renData?.summary?.expiredValue || 0)} accent="red" />
                <KpiCard label="Total Tracked" value={renData?.summary?.totalTracked || 0} accent="cyan" />
              </div>
              <div className="card">
                <h3 className="card-title" style={{ marginBottom: 14 }}>
                  {tab === 'upcoming' ? 'Upcoming & Due Today Renewals' : 'Expired Services'}
                </h3>
                {(tab === 'upcoming' ? renData?.upcoming : renData?.expired)?.length === 0 ? (
                  <EmptyState title="No records in this report" description="There are no matching services for the selected range." />
                ) : (
                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Project</th>
                          <th>Client</th>
                          <th>Service</th>
                          <th>Renewal Date</th>
                          <th>Days</th>
                          <th className="text-right">Amount</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(tab === 'upcoming' ? renData.upcoming : renData.expired).map((r) => (
                          <tr key={r.id}>
                            <td className="cell-primary">{r.project_name}</td>
                            <td>{r.organization_name || r.client_name}</td>
                            <td>{r.service_category}</td>
                            <td>{formatDate(r.renewal_date)}</td>
                            <td>{formatDaysRemaining(r.days_remaining)}</td>
                            <td className="text-right font-mono">{formatCurrency(r.renewal_price, r.currency)}</td>
                            <td><Badge status={r.display_status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
