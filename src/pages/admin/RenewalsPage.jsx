import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, CalendarPlus, History, Eye, BellRing, Play } from 'lucide-react';
import { renewalsApi, projectsApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import RenewServiceModal from '../../components/RenewServiceModal';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { formatCurrency, formatDate, formatDateTime, formatDaysRemaining } from '../../utils/format';

const TABS = [
  { key: 'upcoming', label: 'Upcoming (≤7d)' },
  { key: 'due_today', label: 'Due Today' },
  { key: 'expired', label: 'Expired' },
  { key: 'renewed', label: 'Renewed' },
  { key: 'active', label: 'Active' },
  { key: 'all', label: 'All Services' }
];

export default function RenewalsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState({});
  const [tab, setTab] = useState('upcoming');
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  const [renewTarget, setRenewTarget] = useState(null);
  const [renewMode, setRenewMode] = useState('renewed');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyProject, setHistoryProject] = useState(null);
  const [historyRows, setHistoryRows] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadRenewals = useCallback(async () => {
    setLoading(true);
    try {
      const res = await renewalsApi.list();
      setItems(res.data || []);
      setCounts(res.meta?.counts || {});
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadRenewals();
  }, [loadRenewals]);

  const handleRunCheck = async () => {
    setChecking(true);
    try {
      const res = await renewalsApi.checkNow();
      const s = res.data || {};
      const total = (s.upcomingReminders || 0) + (s.finalReminders || 0) + (s.dueTodayReminders || 0) + (s.expiredMarked || 0);
      toast.success(
        total > 0
          ? `Renewal reminder created (${total} new alert${total === 1 ? '' : 's'}).`
          : 'Renewal check completed. All reminders are up to date.'
      );
      loadRenewals();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setChecking(false);
    }
  };

  const openHistory = async (project) => {
    setHistoryProject(project);
    setHistoryOpen(true);
    setHistoryLoading(true);
    try {
      const res = await projectsApi.history(project.id);
      setHistoryRows(res.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  const filtered = tab === 'all' ? items : items.filter((item) => item.display_status === tab);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Renewals & Reminders</h2>
          <p>Automated daily monitoring with 7-day, 1-day, due-today, and expired alerts. Renewals always require manual confirmation.</p>
        </div>
        <Button variant="primary" icon={Play} loading={checking} onClick={handleRunCheck}>
          Run Reminder Check Now
        </Button>
      </div>

      <div className="callout" style={{ marginBottom: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
        <BellRing size={18} color="#38BDF8" style={{ flexShrink: 0 }} />
        <span>
          <strong>Reminder Policy:</strong> Services are never auto-extended. Expired services are flagged automatically after
          their end date so you can manually renew, extend, or archive them while preserving history.
        </span>
      </div>

      <div className="tabs" role="tablist" aria-label="Renewal status filter">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={tab === t.key}
            className={`tab-btn ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            <span>{t.label}</span>
            <span className="tab-count">{counts[t.key] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="card">
        {loading ? (
          <TableSkeleton rows={5} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={RefreshCw}
            title={`No ${tab === 'all' ? '' : tab.replace('_', ' ')} services found`}
            description="Switch tabs above or add a new project service to start tracking renewal dates."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {filtered.map((item) => (
              <div
                key={item.id}
                style={{
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: '18px 20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 18,
                  flexWrap: 'wrap'
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14, flex: '1 1 540px' }}>
                  <div>
                    <div className="cell-secondary">Client</div>
                    <div className="cell-primary">{item.organization_name || item.client_name}</div>
                    <div className="cell-secondary">{item.client_name}</div>
                  </div>
                  <div>
                    <div className="cell-secondary">Service / Project</div>
                    <div className="cell-primary">{item.project_name}</div>
                    <div className="cell-secondary">{item.service_category}</div>
                  </div>
                  <div>
                    <div className="cell-secondary">Renewal Date</div>
                    <div className="cell-primary">{formatDate(item.renewal_date)}</div>
                    <div className="cell-secondary">{formatDaysRemaining(item.days_remaining)}</div>
                  </div>
                  <div>
                    <div className="cell-secondary">Renewal Amount</div>
                    <div className="cell-primary font-mono">{formatCurrency(item.renewal_price, item.currency)}</div>
                    <div style={{ marginTop: 4 }}><Badge status={item.display_status} /></div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Link to={`/admin/projects/${item.id}`} className="btn btn-secondary btn-sm">
                    <Eye size={14} /> View Details
                  </Link>
                  <Button
                    variant="success"
                    size="sm"
                    icon={RefreshCw}
                    onClick={() => {
                      setRenewTarget(item);
                      setRenewMode('renewed');
                    }}
                  >
                    Renew Service
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={CalendarPlus}
                    onClick={() => {
                      setRenewTarget(item);
                      setRenewMode('extended');
                    }}
                  >
                    Extend Date
                  </Button>
                  <Button variant="ghost" size="sm" icon={History} onClick={() => openHistory(item)}>
                    History
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <RenewServiceModal
        isOpen={Boolean(renewTarget)}
        onClose={() => setRenewTarget(null)}
        project={renewTarget}
        mode={renewMode}
        onCompleted={loadRenewals}
      />

      <Modal
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        size="lg"
        title="Renewal History"
        subtitle={historyProject ? `${historyProject.project_name} · ${historyProject.organization_name || historyProject.client_name}` : ''}
      >
        {historyLoading ? (
          <TableSkeleton rows={3} />
        ) : !historyRows.length ? (
          <EmptyState title="No history yet" description="Renewal and extension actions for this service will appear here." />
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Previous Period</th>
                  <th>New Period</th>
                  <th className="text-right">Amount</th>
                  <th>By</th>
                  <th>Date</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {historyRows.map((h) => (
                  <tr key={h.id}>
                    <td>
                      <Badge
                        status={h.action_type === 'expired' ? 'expired' : h.action_type === 'renewed' ? 'renewed' : 'active'}
                        label={h.action_type.charAt(0).toUpperCase() + h.action_type.slice(1)}
                      />
                    </td>
                    <td>{formatDate(h.previous_start_date)} → {formatDate(h.previous_renewal_date)}</td>
                    <td>{formatDate(h.new_start_date)} → {formatDate(h.new_renewal_date)}</td>
                    <td className="text-right font-mono">{formatCurrency(h.renewal_amount)}</td>
                    <td>{h.renewed_by_name || 'System'}</td>
                    <td>{formatDateTime(h.created_at)}</td>
                    <td className="text-muted">{h.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}
