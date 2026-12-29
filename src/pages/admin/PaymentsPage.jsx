import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, CreditCard, IndianRupee, Clock, Wallet, Download } from 'lucide-react';
import { paymentsApi, clientsApi, projectsApi } from '../../services/api';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import KpiCard from '../../components/KpiCard';
import SearchBar from '../../components/SearchBar';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import PaymentFormModal from '../../components/PaymentFormModal';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { formatCurrency, formatDate, formatMethodLabel, exportToCsv } from '../../utils/format';

export default function PaymentsPage() {
  const toast = useToast();
  const [payments, setPayments] = useState([]);
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [clientId, setClientId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const debouncedSearch = useDebounce(search);

  useEffect(() => {
    clientsApi.list({ limit: 100 }).then((r) => setClients(r.data || [])).catch(() => {});
    projectsApi.list({ limit: 100 }).then((r) => setProjects(r.data || [])).catch(() => {});
  }, []);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await paymentsApi.list({
        search: debouncedSearch,
        clientId: clientId || undefined,
        projectId: projectId || undefined,
        status: status || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        page,
        limit: 10
      });
      setPayments(res.data || []);
      setMeta(res.meta);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, clientId, projectId, status, startDate, endDate, page, toast]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, clientId, projectId, status, startDate, endDate]);

  const handleExport = () => {
    if (!payments.length) return;
    exportToCsv(
      'nexora-payments.csv',
      payments.map((p) => ({
        PaymentID: p.payment_code,
        Client: p.organization_name || p.client_name,
        Project: p.project_name,
        Date: p.payment_date,
        Method: formatMethodLabel(p.payment_method),
        Reference: p.transaction_reference || '',
        Amount: p.amount,
        Status: p.payment_status
      }))
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Payment Management</h2>
          <p>Record client transactions, monitor pending balances, and track partial settlements.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="secondary" icon={Download} onClick={handleExport} disabled={!payments.length}>
            Export CSV
          </Button>
          <Button
            variant="primary"
            icon={Plus}
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            Record Payment
          </Button>
        </div>
      </div>

      <div className="kpi-grid">
        <KpiCard label="Total Collected" value={formatCurrency(meta?.totalCollected || 0)} icon={IndianRupee} accent="green" subtitle="Paid & partial entries" />
        <KpiCard label="Pending Payments" value={formatCurrency(meta?.totalPending || 0)} icon={Clock} accent="amber" subtitle="Awaiting settlement" />
        <KpiCard label="Partial Payments" value={formatCurrency(meta?.totalPartial || 0)} icon={Wallet} accent="blue" subtitle="Milestone installments" />
      </div>

      <div className="card">
        <div className="toolbar">
          <SearchBar value={search} onChange={setSearch} placeholder="Search payment ID, reference, client..." />
          <div className="toolbar-group">
            <select className="form-control" style={{ width: 'auto', minHeight: 38 }} aria-label="Filter by client" value={clientId} onChange={(e) => setClientId(e.target.value)}>
              <option value="">All Clients</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.organization_name || c.client_name}</option>)}
            </select>
            <select className="form-control" style={{ width: 'auto', minHeight: 38 }} aria-label="Filter by project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
              <option value="">All Projects</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.project_name}</option>)}
            </select>
            <select className="form-control" style={{ width: 'auto', minHeight: 38 }} aria-label="Filter by payment status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
              <option value="pending">Pending</option>
              <option value="refunded">Refunded</option>
            </select>
            <input type="date" className="form-control" style={{ width: 'auto', minHeight: 38 }} aria-label="Start date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <input type="date" className="form-control" style={{ width: 'auto', minHeight: 38 }} aria-label="End date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} />
        ) : payments.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="No payment records found."
            description="Record a payment or adjust your filters to inspect transaction history."
            actionLabel="+ Record Payment"
            onAction={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          />
        ) : (
          <>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Payment ID</th>
                    <th>Client</th>
                    <th>Project</th>
                    <th>Date</th>
                    <th>Method</th>
                    <th>Reference</th>
                    <th className="text-right">Amount</th>
                    <th>Status</th>
                    <th>Edit</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="font-mono">{p.payment_code}</td>
                      <td>
                        <Link to={`/admin/clients/${p.client_id}`} style={{ color: '#E2E8F0' }}>
                          {p.organization_name || p.client_name}
                        </Link>
                      </td>
                      <td>
                        <Link to={`/admin/projects/${p.project_id}`} style={{ color: 'var(--cyan)' }}>
                          {p.project_name}
                        </Link>
                      </td>
                      <td>{formatDate(p.payment_date)}</td>
                      <td>{formatMethodLabel(p.payment_method)}</td>
                      <td className="font-mono">{p.transaction_reference || '—'}</td>
                      <td className="text-right font-mono" style={{ fontWeight: 600 }}>{formatCurrency(p.amount, p.currency)}</td>
                      <td><Badge status={p.payment_status} /></td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          title="Edit Payment"
                          aria-label={`Edit payment ${p.payment_code}`}
                          onClick={() => {
                            setEditing(p);
                            setModalOpen(true);
                          }}
                        >
                          <Pencil size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </div>

      <PaymentFormModal isOpen={modalOpen} onClose={() => setModalOpen(false)} initialData={editing} onSaved={loadPayments} />
    </div>
  );
}
