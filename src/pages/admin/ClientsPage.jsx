import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, Pencil, Archive, Users, Download } from 'lucide-react';
import { clientsApi } from '../../services/api';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import SearchBar from '../../components/SearchBar';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import ConfirmDialog from '../../components/ConfirmDialog';
import ClientFormModal from '../../components/ClientFormModal';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { formatCurrency, formatDate, exportToCsv } from '../../utils/format';

export default function ClientsPage() {
  const toast = useToast();
  const [clients, setClients] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('active');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiving, setArchiving] = useState(false);

  const debouncedSearch = useDebounce(search);

  const loadClients = useCallback(async () => {
    setLoading(true);
    try {
      const res = await clientsApi.list({
        search: debouncedSearch,
        status: status === 'all' ? undefined : status,
        sortBy,
        sortDir,
        page,
        limit: 10
      });
      setClients(res.data || []);
      setMeta(res.meta);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, sortBy, sortDir, page, toast]);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status]);

  const handleArchive = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      const res = await clientsApi.archive(archiveTarget.id);
      toast.success(res.message);
      setArchiveTarget(null);
      loadClients();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setArchiving(false);
    }
  };

  const handleExport = () => {
    if (!clients.length) return;
    exportToCsv(
      'nexora-clients.csv',
      clients.map((c) => ({
        ClientID: c.client_code,
        Name: c.client_name,
        Organization: c.organization_name || '',
        Phone: c.phone,
        Email: c.email,
        Projects: c.project_count,
        TotalPaid: c.total_paid,
        Status: c.status,
        CreatedDate: String(c.created_at).slice(0, 10)
      }))
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Client Management</h2>
          <p>Manage organizations, contacts, associated projects, and payment history.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="secondary" icon={Download} onClick={handleExport} disabled={!clients.length}>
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
            Add Client
          </Button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search name, organization, email, phone..."
          />
          <div className="toolbar-group">
            <select
              className="form-control"
              style={{ width: 'auto', minHeight: 38 }}
              aria-label="Filter clients by status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="active">Active Clients</option>
              <option value="archived">Archived Clients</option>
              <option value="all">All Clients</option>
            </select>
            <select
              className="form-control"
              style={{ width: 'auto', minHeight: 38 }}
              aria-label="Sort clients"
              value={`${sortBy}:${sortDir}`}
              onChange={(e) => {
                const [col, dir] = e.target.value.split(':');
                setSortBy(col);
                setSortDir(dir);
              }}
            >
              <option value="created_at:desc">Newest First</option>
              <option value="created_at:asc">Oldest First</option>
              <option value="name:asc">Name (A–Z)</option>
              <option value="projects:desc">Most Projects</option>
            </select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} />
        ) : clients.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No clients found."
            description={
              search
                ? 'Try adjusting your search or filter criteria.'
                : 'Start managing your clients by adding your first client.'
            }
            actionLabel={search ? undefined : '+ Add Client'}
            onAction={
              search
                ? undefined
                : () => {
                    setEditing(null);
                    setModalOpen(true);
                  }
            }
          />
        ) : (
          <>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Client ID</th>
                    <th>Client / Organization</th>
                    <th>Contact</th>
                    <th>Projects</th>
                    <th className="text-right">Total Paid</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((c) => (
                    <tr key={c.id}>
                      <td className="font-mono" style={{ fontSize: 13 }}>{c.client_code}</td>
                      <td>
                        <Link to={`/admin/clients/${c.id}`} className="cell-primary" style={{ color: '#E2E8F0' }}>
                          {c.client_name}
                        </Link>
                        {c.organization_name && <div className="cell-secondary">{c.organization_name}</div>}
                      </td>
                      <td>
                        <div style={{ fontSize: 13.5 }}>{c.email}</div>
                        <div className="cell-secondary">{c.phone}</div>
                      </td>
                      <td>{c.project_count}</td>
                      <td className="text-right font-mono" style={{ fontWeight: 600 }}>{formatCurrency(c.total_paid)}</td>
                      <td><Badge status={c.status} /></td>
                      <td>{formatDate(c.created_at)}</td>
                      <td>
                        <div className="table-actions">
                          <Link
                            to={`/admin/clients/${c.id}`}
                            className="btn btn-ghost btn-icon"
                            title="View Client Details"
                            aria-label={`View ${c.client_name}`}
                          >
                            <Eye size={16} />
                          </Link>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            title="Edit Client"
                            aria-label={`Edit ${c.client_name}`}
                            onClick={() => {
                              setEditing(c);
                              setModalOpen(true);
                            }}
                          >
                            <Pencil size={16} />
                          </button>
                          {c.status === 'active' && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon"
                              style={{ color: '#FCA5A5' }}
                              title="Archive Client"
                              aria-label={`Archive ${c.client_name}`}
                              onClick={() => setArchiveTarget(c)}
                            >
                              <Archive size={16} />
                            </button>
                          )}
                        </div>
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

      <ClientFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialData={editing}
        onSaved={loadClients}
      />

      <ConfirmDialog
        isOpen={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchive}
        loading={archiving}
        title="Archive Client"
        message={`Archive "${archiveTarget?.client_name}"? Their projects, renewal records, and payment history will remain safely preserved.`}
        confirmLabel="Archive Client"
        variant="danger"
      />
    </div>
  );
}
