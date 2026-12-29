import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Shield, Tags, Activity, BellRing } from 'lucide-react';
import { categoriesApi, settingsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Modal from '../../components/Modal';
import { FormField } from '../../components/FormField';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { formatDateTime } from '../../utils/format';

export default function SettingsPage() {
  const { admin, updateAdmin } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('categories');

  // Service categories
  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(true);
  const [catModal, setCatModal] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', description: '', is_active: true });
  const [catSaving, setCatSaving] = useState(false);

  // Profile & password
  const [profile, setProfile] = useState({ full_name: admin?.full_name || '', phone: admin?.phone || '' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [passwords, setPasswords] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [pwSaving, setPwSaving] = useState(false);

  // Activity logs
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);

  const loadCategories = useCallback(async () => {
    setCatLoading(true);
    try {
      const res = await categoriesApi.list({ includeInactive: 'true' });
      setCategories(res.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCatLoading(false);
    }
  }, [toast]);

  const loadLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const res = await settingsApi.activityLogs({ limit: 50 });
      setLogs(res.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLogsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadCategories();
    loadLogs();
  }, [loadCategories, loadLogs]);

  const saveCategory = async (e) => {
    e.preventDefault();
    if (catForm.name.trim().length < 2) {
      toast.error('Enter a valid category name.');
      return;
    }
    setCatSaving(true);
    try {
      if (editingCat) {
        const res = await categoriesApi.update(editingCat.id, catForm);
        toast.success(res.message);
      } else {
        const res = await categoriesApi.create(catForm);
        toast.success(res.message);
      }
      setCatModal(false);
      loadCategories();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCatSaving(false);
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      const res = await settingsApi.updateProfile(profile);
      updateAdmin(res.data);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProfileSaving(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (passwords.new_password.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }
    if (passwords.new_password !== passwords.confirm_password) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    setPwSaving(true);
    try {
      const res = await settingsApi.changePassword({
        current_password: passwords.current_password,
        new_password: passwords.new_password
      });
      toast.success(res.message);
      setPasswords({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Settings & Administration</h2>
          <p>Configure service categories, update admin security, and review system audit logs.</p>
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button type="button" className={`tab-btn ${tab === 'categories' ? 'active' : ''}`} onClick={() => setTab('categories')}>
          <Tags size={15} /> Service Categories
        </button>
        <button type="button" className={`tab-btn ${tab === 'account' ? 'active' : ''}`} onClick={() => setTab('account')}>
          <Shield size={15} /> Admin Account & Security
        </button>
        <button type="button" className={`tab-btn ${tab === 'reminders' ? 'active' : ''}`} onClick={() => setTab('reminders')}>
          <BellRing size={15} /> Reminder Channels
        </button>
        <button type="button" className={`tab-btn ${tab === 'logs' ? 'active' : ''}`} onClick={() => setTab('logs')}>
          <Activity size={15} /> Activity Logs
        </button>
      </div>

      {tab === 'categories' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Configurable Service Categories</h3>
              <p className="card-subtitle">Add or update the service types available when creating projects.</p>
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => {
                setEditingCat(null);
                setCatForm({ name: '', description: '', is_active: true });
                setCatModal(true);
              }}
            >
              Add Category
            </Button>
          </div>
          {catLoading ? (
            <TableSkeleton rows={5} />
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Category Name</th>
                    <th>Description</th>
                    <th>Projects</th>
                    <th>Status</th>
                    <th>Edit</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat.id}>
                      <td className="cell-primary">{cat.name}</td>
                      <td className="text-muted">{cat.description || '—'}</td>
                      <td>{cat.project_count}</td>
                      <td><Badge status={cat.is_active ? 'active' : 'archived'} label={cat.is_active ? 'Active' : 'Disabled'} /></td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          aria-label={`Edit ${cat.name}`}
                          onClick={() => {
                            setEditingCat(cat);
                            setCatForm({ name: cat.name, description: cat.description || '', is_active: Boolean(cat.is_active) });
                            setCatModal(true);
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
          )}
        </div>
      )}

      {tab === 'account' && (
        <div className="grid-2">
          <form className="card" onSubmit={saveProfile}>
            <h3 className="card-title" style={{ marginBottom: 16 }}>Admin Profile</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <FormField label="Email Address" htmlFor="prof-email">
                <input id="prof-email" className="form-control" value={admin?.email || ''} disabled />
              </FormField>
              <FormField label="Full Name" htmlFor="prof-name" required>
                <input id="prof-name" className="form-control" value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} />
              </FormField>
              <FormField label="Phone" htmlFor="prof-phone">
                <input id="prof-phone" className="form-control" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
              </FormField>
              <div>
                <Button type="submit" variant="primary" loading={profileSaving}>Save Profile</Button>
              </div>
            </div>
          </form>

          <form className="card" onSubmit={savePassword}>
            <h3 className="card-title" style={{ marginBottom: 16 }}>Change Password</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <FormField label="Current Password" htmlFor="pw-cur" required>
                <input id="pw-cur" type="password" className="form-control" value={passwords.current_password} onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })} />
              </FormField>
              <FormField label="New Password" htmlFor="pw-new" required hint="Minimum 8 characters">
                <input id="pw-new" type="password" className="form-control" value={passwords.new_password} onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} />
              </FormField>
              <FormField label="Confirm New Password" htmlFor="pw-conf" required>
                <input id="pw-conf" type="password" className="form-control" value={passwords.confirm_password} onChange={(e) => setPasswords({ ...passwords, confirm_password: e.target.value })} />
              </FormField>
              <div>
                <Button type="submit" variant="primary" loading={pwSaving}>Update Password</Button>
              </div>
            </div>
          </form>
        </div>
      )}

      {tab === 'reminders' && (
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: 14 }}>Automated Renewal Reminder Architecture</h3>
          <div className="grid-3">
            <div className="callout">
              <strong style={{ display: 'block', marginBottom: 6 }}>In-App Alerts (Active)</strong>
              Daily <code>node-cron</code> checks flag 7-day, 1-day, due-today, and expired services with deduplication.
            </div>
            <div className="callout">
              <strong style={{ display: 'block', marginBottom: 6 }}>Email Integration (Ready)</strong>
              Toggle <code>ENABLE_EMAIL_NOTIFICATIONS</code> in <code>backend/.env</code> and connect SMTP / SendGrid in <code>notificationService.js</code>.
            </div>
            <div className="callout">
              <strong style={{ display: 'block', marginBottom: 6 }}>WhatsApp Integration (Ready)</strong>
              Toggle <code>ENABLE_WHATSAPP_NOTIFICATIONS</code> in <code>backend/.env</code> and attach Meta Cloud API or Twilio adapter.
            </div>
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">System Activity Logs</h3>
            <Button variant="secondary" size="sm" onClick={loadLogs}>Refresh</Button>
          </div>
          {logsLoading ? (
            <TableSkeleton rows={5} />
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Description</th>
                    <th>Admin</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td>{formatDateTime(l.created_at)}</td>
                      <td className="font-mono" style={{ fontSize: 12.5 }}>{l.action}</td>
                      <td>{l.entity_type}</td>
                      <td>{l.description}</td>
                      <td>{l.admin_name || 'System'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={catModal}
        onClose={() => setCatModal(false)}
        title={editingCat ? 'Edit Service Category' : 'Add Service Category'}
        size="sm"
      >
        <form onSubmit={saveCategory} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <FormField label="Category Name" htmlFor="cat-name" required>
            <input id="cat-name" className="form-control" placeholder="e.g. Cloud Security Audit" value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} />
          </FormField>
          <FormField label="Description" htmlFor="cat-desc">
            <textarea id="cat-desc" className="form-control" placeholder="Short summary of this service type..." value={catForm.description} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} />
          </FormField>
          {editingCat && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14 }}>
              <input type="checkbox" checked={catForm.is_active} onChange={(e) => setCatForm({ ...catForm, is_active: e.target.checked })} />
              Category is active and selectable
            </label>
          )}
          <div className="form-actions">
            <Button variant="secondary" onClick={() => setCatModal(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={catSaving}>Save Category</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
