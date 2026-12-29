import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, Pencil, Archive, Briefcase, RefreshCw } from 'lucide-react';
import { projectsApi, categoriesApi, clientsApi } from '../../services/api';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import SearchBar from '../../components/SearchBar';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import ConfirmDialog from '../../components/ConfirmDialog';
import ProjectFormModal from '../../components/ProjectFormModal';
import RenewServiceModal from '../../components/RenewServiceModal';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { formatCurrency, formatDate, formatDaysRemaining } from '../../utils/format';

export default function ProjectsPage() {
  const toast = useToast();
  const [projects, setProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [clients, setClients] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [clientId, setClientId] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [renewTarget, setRenewTarget] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [archiving, setArchiving] = useState(false);

  const debouncedSearch = useDebounce(search);

  useEffect(() => {
    categoriesApi.list().then((res) => setCategories(res.data || [])).catch(() => {});
    clientsApi.list({ limit: 100 }).then((res) => setClients(res.data || [])).catch(() => {});
  }, []);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await projectsApi.list({
        search: debouncedSearch,
        status: status || undefined,
        categoryId: categoryId || undefined,
        clientId: clientId || undefined,
        includeArchived: status === 'archived' ? 'true' : undefined,
        page,
        limit: 10
      });
      setProjects(res.data || []);
      setMeta(res.meta);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, categoryId, clientId, page, toast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, categoryId, clientId]);

  const handleArchive = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    try {
      const res = await projectsApi.archive(archiveTarget.id);
      toast.success(res.message);
      setArchiveTarget(null);
      loadProjects();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setArchiving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Projects & Services</h2>
          <p>Assign client services, configure service periods, and monitor renewal dates.</p>
        </div>
        <Button
          variant="primary"
          icon={Plus}
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          Add Project
        </Button>
      </div>

      <div className="card">
        <div className="toolbar">
          <SearchBar value={search} onChange={setSearch} placeholder="Search project, code, client, service..." />
          <div className="toolbar-group">
            <select
              className="form-control"
              style={{ width: 'auto', minHeight: 38 }}
              aria-label="Filter by client"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
            >
              <option value="">All Clients</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.organization_name || c.client_name}</option>
              ))}
            </select>
            <select
              className="form-control"
              style={{ width: 'auto', minHeight: 38 }}
              aria-label="Filter by service category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
            <select
              className="form-control"
              style={{ width: 'auto', minHeight: 38 }}
              aria-label="Filter by status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All Active & Tracked</option>
              <option value="active">Active</option>
              <option value="due_today">Due Today</option>
              <option value="renewed">Renewed</option>
              <option value="expired">Expired</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} />
        ) : projects.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No projects found."
            description="Add a client project or adjust your active filters to view services."
            actionLabel="+ Add Project"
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
                    <th>Project / Service</th>
                    <th>Client</th>
                    <th>Category</th>
                    <th>Renewal Date</th>
                    <th className="text-right">Price / Billing</th>
                    <th>Service Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <Link to={`/admin/projects/${p.id}`} className="cell-primary" style={{ color: '#E2E8F0' }}>
                          {p.project_name}
                        </Link>
                        <div className="cell-secondary font-mono">{p.project_code}</div>
                      </td>
                      <td>
                        <Link to={`/admin/clients/${p.client_id}`} style={{ color: 'var(--cyan)' }}>
                          {p.organization_name || p.client_name}
                        </Link>
                      </td>
                      <td>{p.service_category}</td>
                      <td>
                        <div>{formatDate(p.renewal_date)}</div>
                        <div className="cell-secondary">{formatDaysRemaining(p.days_remaining)}</div>
                      </td>
                      <td className="text-right">
                        <div className="font-mono" style={{ fontWeight: 600 }}>{formatCurrency(p.renewal_price, p.currency)}</div>
                        <div style={{ marginTop: 3 }}>
                          <Badge status={p.billing_status} />
                        </div>
                      </td>
                      <td><Badge status={p.display_status} /></td>
                      <td>
                        <div className="table-actions">
                          <Link to={`/admin/projects/${p.id}`} className="btn btn-ghost btn-icon" title="View Details" aria-label={`View ${p.project_name}`}>
                            <Eye size={16} />
                          </Link>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            title="Renew Service"
                            aria-label={`Renew ${p.project_name}`}
                            style={{ color: '#4ADE80' }}
                            onClick={() => setRenewTarget(p)}
                          >
                            <RefreshCw size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            title="Edit Project"
                            aria-label={`Edit ${p.project_name}`}
                            onClick={() => {
                              setEditing(p);
                              setModalOpen(true);
                            }}
                          >
                            <Pencil size={15} />
                          </button>
                          {p.service_status !== 'archived' && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon"
                              title="Archive Project"
                              aria-label={`Archive ${p.project_name}`}
                              style={{ color: '#FCA5A5' }}
                              onClick={() => setArchiveTarget(p)}
                            >
                              <Archive size={15} />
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

      <ProjectFormModal isOpen={modalOpen} onClose={() => setModalOpen(false)} initialData={editing} onSaved={loadProjects} />
      <RenewServiceModal isOpen={Boolean(renewTarget)} onClose={() => setRenewTarget(null)} project={renewTarget} mode="renewed" onCompleted={loadProjects} />
      <ConfirmDialog
        isOpen={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleArchive}
        loading={archiving}
        title="Archive Project"
        message={`Archive "${archiveTarget?.project_name}"? Past payments and renewal history will remain safely stored.`}
        confirmLabel="Archive Project"
        variant="danger"
      />
    </div>
  );
}
