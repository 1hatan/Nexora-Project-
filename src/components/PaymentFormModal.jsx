import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import Button from './Button';
import { FormField } from './FormField';
import { clientsApi, projectsApi, paymentsApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { todayISO, formatCurrency } from '../utils/format';

export default function PaymentFormModal({
  isOpen,
  onClose,
  initialData = null,
  defaultClientId = '',
  defaultProjectId = '',
  onSaved
}) {
  const toast = useToast();
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    client_id: '',
    project_id: '',
    amount: '',
    payment_date: todayISO(),
    payment_method: 'bank_transfer',
    transaction_reference: '',
    payment_status: 'paid',
    description: ''
  });

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    clientsApi
      .list({ limit: 100 })
      .then((res) => setClients(res.data || []))
      .catch(() => {});

    if (initialData) {
      setForm({
        client_id: String(initialData.client_id || ''),
        project_id: String(initialData.project_id || ''),
        amount: initialData.amount ?? '',
        payment_date: String(initialData.payment_date || todayISO()).slice(0, 10),
        payment_method: initialData.payment_method || 'bank_transfer',
        transaction_reference: initialData.transaction_reference || '',
        payment_status: initialData.payment_status || 'paid',
        description: initialData.description || ''
      });
    } else {
      setForm({
        client_id: defaultClientId ? String(defaultClientId) : '',
        project_id: defaultProjectId ? String(defaultProjectId) : '',
        amount: '',
        payment_date: todayISO(),
        payment_method: 'bank_transfer',
        transaction_reference: '',
        payment_status: 'paid',
        description: ''
      });
    }
  }, [isOpen, initialData, defaultClientId, defaultProjectId]);

  useEffect(() => {
    if (!isOpen) return;
    const params = { limit: 100 };
    if (form.client_id) params.clientId = form.client_id;
    projectsApi
      .list(params)
      .then((res) => setProjects(res.data || []))
      .catch(() => setProjects([]));
  }, [isOpen, form.client_id]);

  const selectedProject = projects.find((p) => String(p.id) === String(form.project_id));

  const validate = () => {
    const next = {};
    if (!form.client_id) next.client_id = 'Please select a client.';
    if (!form.project_id) next.project_id = 'Please select a project.';
    if (!form.amount || Number(form.amount) <= 0 || Number.isNaN(Number(form.amount))) {
      next.amount = 'Enter a valid amount greater than zero.';
    }
    if (!form.payment_date) next.payment_date = 'Select a payment date.';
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
        project_id: Number(form.project_id),
        amount: Number(form.amount)
      };
      const res = initialData
        ? await paymentsApi.update(initialData.id, payload)
        : await paymentsApi.create(payload);
      toast.success(res.message || (initialData ? 'Payment updated successfully.' : 'Payment recorded successfully.'));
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
      title={initialData ? 'Edit Payment Record' : 'Record Payment'}
      subtitle="Track full, partial, or pending payments accurately."
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <FormField label="Client" htmlFor="pay-client" required error={errors.client_id}>
            <select
              id="pay-client"
              className={`form-control ${errors.client_id ? 'has-error' : ''}`}
              value={form.client_id}
              disabled={Boolean(initialData)}
              onChange={(e) => setForm({ ...form, client_id: e.target.value, project_id: '' })}
            >
              <option value="">Select client...</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.organization_name ? `${c.organization_name} — ${c.client_name}` : c.client_name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Project / Service" htmlFor="pay-project" required error={errors.project_id}>
            <select
              id="pay-project"
              className={`form-control ${errors.project_id ? 'has-error' : ''}`}
              value={form.project_id}
              disabled={Boolean(initialData)}
              onChange={(e) => {
                const chosen = projects.find((p) => String(p.id) === e.target.value);
                setForm({
                  ...form,
                  project_id: e.target.value,
                  client_id: chosen ? String(chosen.client_id) : form.client_id
                });
              }}
            >
              <option value="">Select project...</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.project_name} ({formatCurrency(p.renewal_price, p.currency)})
                </option>
              ))}
            </select>
          </FormField>

          {selectedProject && !initialData && (
            <div className="col-span-2 callout" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <span>Agreed Price: <strong>{formatCurrency(selectedProject.renewal_price, selectedProject.currency)}</strong></span>
              <span>Already Paid: <strong className="text-success">{formatCurrency(selectedProject.paid_amount, selectedProject.currency)}</strong></span>
              <span>Balance Due: <strong className="text-warning">{formatCurrency(selectedProject.balance_due, selectedProject.currency)}</strong></span>
            </div>
          )}

          <FormField label="Amount" htmlFor="pay-amount" required error={errors.amount}>
            <input
              id="pay-amount"
              type="number"
              step="0.01"
              min="0.01"
              className={`form-control ${errors.amount ? 'has-error' : ''}`}
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </FormField>

          <FormField label="Payment Date" htmlFor="pay-date" required error={errors.payment_date}>
            <input
              id="pay-date"
              type="date"
              className={`form-control ${errors.payment_date ? 'has-error' : ''}`}
              value={form.payment_date}
              onChange={(e) => setForm({ ...form, payment_date: e.target.value })}
            />
          </FormField>

          <FormField label="Payment Method" htmlFor="pay-method">
            <select
              id="pay-method"
              className="form-control"
              value={form.payment_method}
              onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
            >
              <option value="bank_transfer">Bank Transfer</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="cash">Cash</option>
              <option value="cheque">Cheque</option>
              <option value="other">Other</option>
            </select>
          </FormField>

          <FormField label="Payment Status" htmlFor="pay-status">
            <select
              id="pay-status"
              className="form-control"
              value={form.payment_status}
              onChange={(e) => setForm({ ...form, payment_status: e.target.value })}
            >
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
              <option value="pending">Pending</option>
              <option value="refunded">Refunded</option>
            </select>
          </FormField>

          <FormField label="Transaction Reference" htmlFor="pay-ref" className="col-span-2">
            <input
              id="pay-ref"
              className="form-control"
              placeholder="e.g. TXN-884210 / Cheque # / UPI Ref"
              value={form.transaction_reference}
              onChange={(e) => setForm({ ...form, transaction_reference: e.target.value })}
            />
          </FormField>

          <FormField label="Description / Notes" htmlFor="pay-desc" className="col-span-2">
            <textarea
              id="pay-desc"
              className="form-control"
              placeholder="Milestone details or invoice reference..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </FormField>
        </div>

        <div className="form-actions">
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" variant="primary" loading={saving}>
            {initialData ? 'Save Changes' : 'Record Payment'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
