import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import Button from './Button';
import { FormField } from './FormField';
import { clientsApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatPhoneInput } from '../utils/format';

const EMPTY = {
  client_name: '',
  organization_name: '',
  phone: '',
  email: '',
  description: '',
  status: 'active'
};

export default function ClientFormModal({ isOpen, onClose, initialData = null, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm(
        initialData
          ? {
              client_name: initialData.client_name || '',
              organization_name: initialData.organization_name || '',
              phone: initialData.phone || '',
              email: initialData.email || '',
              description: initialData.description || '',
              status: initialData.status || 'active'
            }
          : EMPTY
      );
      setErrors({});
    }
  }, [isOpen, initialData]);

  const validate = () => {
    const next = {};
    if (form.client_name.trim().length < 2) next.client_name = 'Enter the client full name.';
    if (!/^[+\d][\d\s\-()]{6,25}$/.test(form.phone.trim())) next.phone = 'Enter a valid phone number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Please enter a valid email address.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const res = initialData
        ? await clientsApi.update(initialData.id, form)
        : await clientsApi.create(form);
      toast.success(res.message || (initialData ? 'Client updated successfully.' : 'Client added successfully.'));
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
      title={initialData ? 'Edit Client' : 'Add New Client'}
      subtitle="Keep contact information accurate for project assignments and renewal reminders."
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <FormField label="Client Name" htmlFor="cf-name" required error={errors.client_name}>
            <input
              id="cf-name"
              className={`form-control ${errors.client_name ? 'has-error' : ''}`}
              placeholder="e.g. Aarav Mehta"
              value={form.client_name}
              onChange={(e) => setForm({ ...form, client_name: e.target.value })}
            />
          </FormField>
          <FormField label="Organization Name" htmlFor="cf-org">
            <input
              id="cf-org"
              className="form-control"
              placeholder="e.g. Apex Technologies"
              value={form.organization_name}
              onChange={(e) => setForm({ ...form, organization_name: e.target.value })}
            />
          </FormField>
          <FormField label="Phone Number" htmlFor="cf-phone" required error={errors.phone}>
            <input
              id="cf-phone"
              className={`form-control ${errors.phone ? 'has-error' : ''}`}
              placeholder="+1 415-555-0142"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: formatPhoneInput(e.target.value) })}
            />
          </FormField>
          <FormField label="Email Address" htmlFor="cf-email" required error={errors.email}>
            <input
              id="cf-email"
              type="email"
              className={`form-control ${errors.email ? 'has-error' : ''}`}
              placeholder="name@organization.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </FormField>
          {initialData && (
            <FormField label="Client Status" htmlFor="cf-status">
              <select
                id="cf-status"
                className="form-control"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </FormField>
          )}
          <FormField label="Notes / Description" htmlFor="cf-desc" className="col-span-2">
            <textarea
              id="cf-desc"
              className="form-control"
              placeholder="Business context, billing preferences, or account notes..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </FormField>
        </div>
        <div className="form-actions">
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" variant="primary" loading={saving}>
            {initialData ? 'Save Changes' : 'Add Client'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
