import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import Button from './Button';
import { FormField } from './FormField';
import { clientsApi, categoriesApi, projectsApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { todayISO, addMonthsISO } from '../utils/format';

export default function ProjectFormModal({ isOpen, onClose, initialData = null, defaultClientId = '', onSaved }) {
  const toast = useToast();
  const [clients, setClients] = useState([]);
  const [categories, setCategories] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    client_id: '',
    service_category_id: '',
    project_name: '',
    description: '',
    start_date: todayISO(),
    renewal_date: addMonthsISO(todayISO(), 12),
    renewal_price: '',
    currency: 'INR',
    service_status: 'active'
  });

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    Promise.all([
      clientsApi.list({ limit: 100, status: 'active' }),
      categoriesApi.list()
    ])
      .then(([cRes, catRes]) => {
        setClients(cRes.data || []);
        setCategories(catRes.data || []);
      })
      .catch(() => {});

    if (initialData) {
      setForm({
        client_id: String(initialData.client_id || ''),
        service_category_id: String(initialData.service_category_id || ''),
        project_name: initialData.project_name || '',
        description: initialData.description || '',
        start_date: String(initialData.start_date || todayISO()).slice(0, 10),
        renewal_date: String(initialData.renewal_date || addMonthsISO(todayISO(), 12)).slice(0, 10),
        renewal_price: initialData.renewal_price ?? '',
        currency: initialData.currency || 'INR',
        service_status: initialData.service_status || 'active'
      });
    } else {
      const start = todayISO();
      setForm({
        client_id: defaultClientId ? String(defaultClientId) : '',
        service_category_id: '',
        project_name: '',
        description: '',
        start_date: start,
        renewal_date: addMonthsISO(start, 12),
        renewal_price: '',
        currency: 'USD',
        service_status: 'active'
      });
    }
  }, [isOpen, initialData, defaultClientId]);

  const validate = () => {
    const next = {};
    if (!form.client_id) next.client_id = 'Please select a client.';
    if (!form.service_category_id) next.service_category_id = 'Please select a service category.';
    if (form.project_name.trim().length < 2) next.project_name = 'Enter a project or service name.';
    if (!form.start_date) next.start_date = 'Select a start date.';
    if (!form.renewal_date) next.renewal_date = 'Select a renewal/end date.';
    if (form.start_date && form.renewal_date && form.renewal_date < form.start_date) {
      next.renewal_date = 'Renewal date must be on or after the start date.';
    }
    if (form.renewal_price === '' || Number(form.renewal_price) < 0 || Number.isNaN(Number(form.renewal_price))) {
      next.renewal_price = 'Enter a valid non-negative renewal amount.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        client_id: Number(form.client_id),
        service_category_id: Number(form.service_category_id),
        renewal_price: Number(form.renewal_price)
      };
      const res = initialData
        ? await projectsApi.update(initialData.id, payload)
        : await projectsApi.create(payload);
      toast.success(res.message || (initialData ? 'Project updated successfully.' : 'Project created successfully.'));
      onSaved(res.data);
      onClose();
    } catch (err) {
      if (err.fieldErrors && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={initialData ? 'Edit Project & Service' : 'Add Project / Service'}
      subtitle="Specify the agreed service period so NEXORA monitors renewals automatically."
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <FormField label="Client" htmlFor="pf-client" required error={errors.client_id}>
            <select
              id="pf-client"
              className={`form-control ${errors.client_id ? 'has-error' : ''}`}
              value={form.client_id}
              onChange={(e) => setForm({ ...form, client_id: e.target.value })}
            >
              <option value="">Select a client...</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.organization_name ? `${c.organization_name} — ${c.client_name}` : c.client_name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Service Category" htmlFor="pf-cat" required error={errors.service_category_id}>
            <select
              id="pf-cat"
              className={`form-control ${errors.service_category_id ? 'has-error' : ''}`}
              value={form.service_category_id}
              onChange={(e) => setForm({ ...form, service_category_id: e.target.value })}
            >
              <option value="">Select a service type...</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Project / Service Name" htmlFor="pf-name" required error={errors.project_name} className="col-span-2">
            <input
              id="pf-name"
              className={`form-control ${errors.project_name ? 'has-error' : ''}`}
              placeholder="e.g. Corporate Website Maintenance Plan"
              value={form.project_name}
              onChange={(e) => setForm({ ...form, project_name: e.target.value })}
            />
          </FormField>

          <FormField label="Start Date" htmlFor="pf-start" required error={errors.start_date}>
            <input
              id="pf-start"
              type="date"
              className={`form-control ${errors.start_date ? 'has-error' : ''}`}
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
            />
          </FormField>

          <FormField label="Renewal / End Date" htmlFor="pf-end" required error={errors.renewal_date}>
            <input
              id="pf-end"
              type="date"
              className={`form-control ${errors.renewal_date ? 'has-error' : ''}`}
              value={form.renewal_date}
              onChange={(e) => setForm({ ...form, renewal_date: e.target.value })}
            />
          </FormField>

          <FormField label="Renewal Price" htmlFor="pf-price" required error={errors.renewal_price}>
            <input
              id="pf-price"
              type="number"
              step="0.01"
              min="0"
              className={`form-control ${errors.renewal_price ? 'has-error' : ''}`}
              placeholder="0.00"
              value={form.renewal_price}
              onChange={(e) => setForm({ ...form, renewal_price: e.target.value })}
            />
          </FormField>

          <FormField label="Currency" htmlFor="pf-cur">
            <select
              id="pf-cur"
              className="form-control"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </FormField>

          {initialData && (
            <FormField label="Service Status" htmlFor="pf-status">
              <select
                id="pf-status"
                className="form-control"
                value={form.service_status}
                onChange={(e) => setForm({ ...form, service_status: e.target.value })}
              >
                <option value="active">Active</option>
                <option value="due_today">Due Today</option>
                <option value="renewed">Renewed</option>
                <option value="expired">Expired</option>
                <option value="archived">Archived</option>
              </select>
            </FormField>
          )}

          <FormField label="Description" htmlFor="pf-desc" className="col-span-2">
            <textarea
              id="pf-desc"
              className="form-control"
              placeholder="Scope of service, deliverables, hosting details, or SLA notes..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </FormField>
        </div>
        <div className="form-actions">
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" variant="primary" loading={saving}>
            {initialData ? 'Save Changes' : 'Create Project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
