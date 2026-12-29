import React, { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, Building2, Plus, Pencil, CreditCard, Calendar } from 'lucide-react';
import { clientsApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import EmptyState from '../../components/EmptyState';
import ClientFormModal from '../../components/ClientFormModal';
import ProjectFormModal from '../../components/ProjectFormModal';
import PaymentFormModal from '../../components/PaymentFormModal';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { formatCurrency, formatDate, formatMethodLabel } from '../../utils/format';

export default function ClientDetailsPage() {
  const { id } = useParams();
  const toast = useToast();
  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [projectOpen, setProjectOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);

  const loadClient = useCallback(async () => {
    setLoading(true);
    try {
      const res = await clientsApi.get(id);
      setBundle(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    loadClient();
  }, [loadClient]);

  if (loading) return <TableSkeleton rows={6} />;
  if (!bundle?.client) {
    return (
      <EmptyState
        title="Client not found"
        description="The requested client record could not be loaded."
        actionLabel="Back to Clients"
        onAction={() => window.history.back()}
      />
    );
  }

  const { client, projects, payments } = bundle;
  const totalContracted = projects
    .filter((p) => p.service_status !== 'archived')
    .reduce((sum, p) => sum + Number(p.renewal_price || 0), 0);
  const totalPaid = payments
    .filter((p) => ['paid', 'partial'].includes(p.payment_status))
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to="/admin/clients" className="btn btn-secondary btn-icon" aria-label="Back to clients">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h2>{client.client_name}</h2>
              <Badge status={client.status} />
            </div>
            <p className="font-mono">{client.client_code}{client.organization_name ? ` · ${client.organization_name}` : ''}</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="secondary" icon={Pencil} onClick={() => setEditOpen(true)}>Edit Client</Button>
          <Button variant="secondary" icon={CreditCard} onClick={() => setPaymentOpen(true)}>Record Payment</Button>
          <Button variant="primary" icon={Plus} onClick={() => setProjectOpen(true)}>Add Project</Button>
        </div>
      </div>

      {/* Profile Summary */}
      <div className="grid-dashboard-main" style={{ marginBottom: 20 }}>
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 14 }}>Client Profile</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <Building2 size={18} color="#38BDF8" />
              <div>
                <div className="cell-secondary">Organization</div>
                <div>{client.organization_name || '—'}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <Mail size={18} color="#38BDF8" />
              <div>
                <div className="cell-secondary">Email</div>
                <div>{client.email}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <Phone size={18} color="#38BDF8" />
              <div>
                <div className="cell-secondary">Phone</div>
                <div>{client.phone}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <Calendar size={18} color="#38BDF8" />
              <div>
                <div className="cell-secondary">Client Since</div>
                <div>{formatDate(client.created_at)}</div>
              </div>
            </div>
          </div>
          {client.description && (
            <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
              {client.description}
            </div>
          )}
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <div className="cell-secondary">Associated Projects</div>
            <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'var(--font-heading)' }}>{projects.length}</div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
            <div>
              <div className="cell-secondary">Contracted Value</div>
              <div className="font-mono" style={{ fontSize: 18, fontWeight: 600 }}>{formatCurrency(totalContracted)}</div>
            </div>
            <div className="text-right">
              <div className="cell-secondary">Total Collected</div>
              <div className="font-mono text-success" style={{ fontSize: 18, fontWeight: 600 }}>{formatCurrency(totalPaid)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Associated Projects */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <h3 className="card-title">Associated Projects & Services</h3>
          <Button variant="primary" size="sm" icon={Plus} onClick={() => setProjectOpen(true)}>Add Project</Button>
        </div>
        {!projects.length ? (
          <EmptyState
            title="No projects yet for this client"
            description="Assign a service or project to start tracking renewals and payments."
            actionLabel="+ Add Project"
            onAction={() => setProjectOpen(true)}
          />
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Service Category</th>
                  <th>Start Date</th>
                  <th>Renewal Date</th>
                  <th className="text-right">Price</th>
                  <th className="text-right">Paid</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link to={`/admin/projects/${p.id}`} style={{ color: 'var(--cyan)', fontWeight: 500 }}>
                        {p.project_name}
                      </Link>
                      <div className="cell-secondary font-mono">{p.project_code}</div>
                    </td>
                    <td>{p.service_category}</td>
                    <td>{formatDate(p.start_date)}</td>
                    <td>{formatDate(p.renewal_date)}</td>
                    <td className="text-right font-mono">{formatCurrency(p.renewal_price, p.currency)}</td>
                    <td className="text-right font-mono text-success">{formatCurrency(p.paid_amount, p.currency)}</td>
                    <td><Badge status={p.service_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment History */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Payment History</h3>
          <Button variant="secondary" size="sm" icon={CreditCard} onClick={() => setPaymentOpen(true)}>Record Payment</Button>
        </div>
        {!payments.length ? (
          <EmptyState title="No payments recorded" description="Recorded transactions for this client will appear here." />
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Project</th>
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
                    <td>
                      <Link to={`/admin/projects/${pay.project_id}`} style={{ color: 'var(--cyan)' }}>
                        {pay.project_name}
                      </Link>
                    </td>
                    <td>{formatDate(pay.payment_date)}</td>
                    <td>{formatMethodLabel(pay.payment_method)}</td>
                    <td className="font-mono">{pay.transaction_reference || '—'}</td>
                    <td className="text-right font-mono" style={{ fontWeight: 600 }}>{formatCurrency(pay.amount)}</td>
                    <td><Badge status={pay.payment_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ClientFormModal isOpen={editOpen} onClose={() => setEditOpen(false)} initialData={client} onSaved={loadClient} />
      <ProjectFormModal isOpen={projectOpen} onClose={() => setProjectOpen(false)} defaultClientId={client.id} onSaved={loadClient} />
      <PaymentFormModal isOpen={paymentOpen} onClose={() => setPaymentOpen(false)} defaultClientId={client.id} onSaved={loadClient} />
    </div>
  );
}
