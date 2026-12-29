import React, { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, RefreshCw, CalendarPlus, CreditCard, History } from 'lucide-react';
import { projectsApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import EmptyState from '../../components/EmptyState';
import ProjectFormModal from '../../components/ProjectFormModal';
import PaymentFormModal from '../../components/PaymentFormModal';
import RenewServiceModal from '../../components/RenewServiceModal';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { formatCurrency, formatDate, formatDateTime, formatDaysRemaining, formatMethodLabel } from '../../utils/format';

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const toast = useToast();
  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [renewMode, setRenewMode] = useState(null);

  const loadProject = useCallback(async () => {
    setLoading(true);
    try {
      const res = await projectsApi.get(id);
      setBundle(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  if (loading) return <TableSkeleton rows={6} />;
  if (!bundle?.project) {
    return <EmptyState title="Project not found" description="This project record could not be loaded." />;
  }

  const { project, payments, renewalHistory } = bundle;
  const pctPaid =
    Number(project.renewal_price) > 0
      ? Math.min(100, Math.round((Number(project.paid_amount) / Number(project.renewal_price)) * 100))
      : 100;

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to="/admin/projects" className="btn btn-secondary btn-icon" aria-label="Back to projects">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2>{project.project_name}</h2>
              <Badge status={project.display_status} />
            </div>
            <p>
              <span className="font-mono">{project.project_code}</span> ·{' '}
              <Link to={`/admin/clients/${project.client_id}`} style={{ color: 'var(--cyan)' }}>
                {project.organization_name || project.client_name}
              </Link>{' '}
              · {project.service_category}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="secondary" icon={Pencil} onClick={() => setEditOpen(true)}>Edit</Button>
          <Button variant="secondary" icon={CalendarPlus} onClick={() => setRenewMode('extended')}>Extend Date</Button>
          <Button variant="success" icon={RefreshCw} onClick={() => setRenewMode('renewed')}>Renew Service</Button>
          <Button variant="primary" icon={CreditCard} onClick={() => setPayOpen(true)}>Record Payment</Button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 14 }}>Service Period & Details</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14 }}>
            <div>
              <div className="cell-secondary">Start Date</div>
              <div style={{ fontWeight: 500 }}>{formatDate(project.start_date)}</div>
            </div>
            <div>
              <div className="cell-secondary">Renewal / End Date</div>
              <div style={{ fontWeight: 500 }}>{formatDate(project.renewal_date)}</div>
            </div>
            <div>
              <div className="cell-secondary">Days Remaining</div>
              <div style={{ fontWeight: 600 }}>{formatDaysRemaining(project.days_remaining)}</div>
            </div>
            <div>
              <div className="cell-secondary">Last Renewed</div>
              <div>{project.last_renewed_at ? formatDateTime(project.last_renewed_at) : 'Initial term'}</div>
            </div>
          </div>
          {project.description && (
            <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border)', color: 'var(--text-secondary)', fontSize: 14 }}>
              {project.description}
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 className="card-title">Billing Status</h3>
            <Badge status={project.billing_status} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12, marginBottom: 16 }}>
            <div>
              <div className="cell-secondary">Agreed Price</div>
              <div className="font-mono" style={{ fontSize: 17, fontWeight: 600 }}>
                {formatCurrency(project.renewal_price, project.currency)}
              </div>
            </div>
            <div>
              <div className="cell-secondary">Collected</div>
              <div className="font-mono text-success" style={{ fontSize: 17, fontWeight: 600 }}>
                {formatCurrency(project.paid_amount, project.currency)}
              </div>
            </div>
            <div>
              <div className="cell-secondary">Balance Due</div>
              <div className="font-mono text-warning" style={{ fontSize: 17, fontWeight: 600 }}>
                {formatCurrency(project.balance_due, project.currency)}
              </div>
            </div>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pctPaid}%`, background: pctPaid >= 100 ? 'var(--success)' : 'var(--primary)' }} />
          </div>
          <div className="cell-secondary" style={{ marginTop: 6 }}>{pctPaid}% of agreed service price collected</div>
        </div>
      </div>

      {/* Renewal History */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <History size={18} color="#38BDF8" />
            <h3 className="card-title">Renewal History</h3>
          </div>
        </div>
        {!renewalHistory.length ? (
          <EmptyState title="No renewal events yet" description="Renewals, extensions, and expirations will be logged here." />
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
                  <th>Recorded At</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {renewalHistory.map((h) => (
                  <tr key={h.id}>
                    <td>
                      <Badge
                        status={h.action_type === 'expired' ? 'expired' : h.action_type === 'renewed' ? 'renewed' : 'active'}
                        label={h.action_type.charAt(0).toUpperCase() + h.action_type.slice(1)}
                      />
                    </td>
                    <td>{formatDate(h.previous_start_date)} → {formatDate(h.previous_renewal_date)}</td>
                    <td>{formatDate(h.new_start_date)} → {formatDate(h.new_renewal_date)}</td>
                    <td className="text-right font-mono">{formatCurrency(h.renewal_amount, project.currency)}</td>
                    <td>{h.renewed_by_name || 'System'}</td>
                    <td>{formatDateTime(h.created_at)}</td>
                    <td className="text-muted">{h.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payments */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Project Payments</h3>
          <Button variant="primary" size="sm" icon={CreditCard} onClick={() => setPayOpen(true)}>Record Payment</Button>
        </div>
        {!payments.length ? (
          <EmptyState title="No payments yet" description="Log a full or partial payment against this service." />
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Date</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th className="text-right">Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((pay) => (
                  <tr key={pay.id}>
                    <td className="font-mono">{pay.payment_code}</td>
                    <td>{formatDate(pay.payment_date)}</td>
                    <td>{formatMethodLabel(pay.payment_method)}</td>
                    <td className="font-mono">{pay.transaction_reference || '—'}</td>
                    <td className="text-right font-mono" style={{ fontWeight: 600 }}>{formatCurrency(pay.amount, project.currency)}</td>
                    <td><Badge status={pay.payment_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ProjectFormModal isOpen={editOpen} onClose={() => setEditOpen(false)} initialData={project} onSaved={loadProject} />
      <PaymentFormModal isOpen={payOpen} onClose={() => setPayOpen(false)} defaultClientId={project.client_id} defaultProjectId={project.id} onSaved={loadProject} />
      <RenewServiceModal isOpen={Boolean(renewMode)} onClose={() => setRenewMode(null)} project={project} mode={renewMode || 'renewed'} onCompleted={loadProject} />
    </div>
  );
}
