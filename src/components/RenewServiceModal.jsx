import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import Button from './Button';
import { FormField } from './FormField';
import { projectsApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { addMonthsISO, formatDate, formatCurrency, todayISO } from '../utils/format';

export default function RenewServiceModal({ isOpen, onClose, project, mode = 'renewed', onCompleted }) {
  const toast = useToast();
  const [form, setForm] = useState({
    new_start_date: todayISO(),
    new_renewal_date: addMonthsISO(todayISO(), 12),
    renewal_amount: '',
    notes: ''
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen && project) {
      const startBase = mode === 'extended' ? String(project.start_date).slice(0, 10) : String(project.renewal_date).slice(0, 10);
      const suggestedEnd = mode === 'extended'
        ? addMonthsISO(project.renewal_date, 1)
        : addMonthsISO(project.renewal_date, 12);

      setForm({
        new_start_date: startBase,
        new_renewal_date: suggestedEnd,
        renewal_amount: project.renewal_price ?? '',
        notes: ''
      });
      setErrors({});
    }
  }, [isOpen, project, mode]);

  if (!project) return null;

  const isExtend = mode === 'extended';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!isExtend && !form.new_start_date) next.new_start_date = 'Select the new start date.';
    if (!form.new_renewal_date) next.new_renewal_date = 'Select the new renewal/end date.';
    const compareStart = isExtend ? String(project.start_date).slice(0, 10) : form.new_start_date;
    if (form.new_renewal_date && compareStart && form.new_renewal_date <= compareStart) {
      next.new_renewal_date = 'New renewal date must be after the start date.';
    }
    if (form.renewal_amount === '' || Number(form.renewal_amount) < 0) {
      next.renewal_amount = 'Enter a valid renewal amount.';
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const res = await projectsApi.renew(project.id, {
        action_type: isExtend ? 'extended' : 'renewed',
        new_start_date: form.new_start_date,
        new_renewal_date: form.new_renewal_date,
        renewal_amount: Number(form.renewal_amount),
        notes: form.notes
      });
      toast.success(res.message || (isExtend ? 'Renewal date extended.' : 'Service renewal completed.'));
      onCompleted();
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
      title={isExtend ? 'Extend Renewal Date' : 'Confirm Service Renewal'}
      subtitle={`${project.project_name} · ${project.organization_name || project.client_name}`}
    >
      <div className="callout" style={{ marginBottom: 18 }}>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>Current Service Period</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, fontSize: 13.5 }}>
          <span>Start: <strong>{formatDate(project.start_date)}</strong></span>
          <span>End/Renewal: <strong>{formatDate(project.renewal_date)}</strong></span>
          <span>Amount: <strong>{formatCurrency(project.renewal_price, project.currency)}</strong></span>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          {!isExtend && (
            <FormField label="New Start Date" htmlFor="rn-start" required error={errors.new_start_date}>
              <input
                id="rn-start"
                type="date"
                className={`form-control ${errors.new_start_date ? 'has-error' : ''}`}
                value={form.new_start_date}
                onChange={(e) => setForm({ ...form, new_start_date: e.target.value })}
              />
            </FormField>
          )}

          <FormField
            label={isExtend ? 'Extended Renewal Date' : 'New Renewal / End Date'}
            htmlFor="rn-end"
            required
            error={errors.new_renewal_date}
            className={isExtend ? 'col-span-2' : ''}
          >
            <input
              id="rn-end"
              type="date"
              className={`form-control ${errors.new_renewal_date ? 'has-error' : ''}`}
              value={form.new_renewal_date}
              onChange={(e) => setForm({ ...form, new_renewal_date: e.target.value })}
            />
          </FormField>

          <FormField label={`Renewal Amount (${project.currency || 'INR'})`} htmlFor="rn-amt" required error={errors.renewal_amount} className="col-span-2">
            <input
              id="rn-amt"
              type="number"
              step="0.01"
              min="0"
              className={`form-control ${errors.renewal_amount ? 'has-error' : ''}`}
              value={form.renewal_amount}
              onChange={(e) => setForm({ ...form, renewal_amount: e.target.value })}
            />
          </FormField>

          <FormField label="Notes (saved to renewal history)" htmlFor="rn-notes" className="col-span-2">
            <textarea
              id="rn-notes"
              className="form-control"
              placeholder={isExtend ? 'Reason for date extension...' : 'Agreement reference, updated SLA terms, etc.'}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </FormField>
        </div>

        <div className="form-actions">
          <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" variant={isExtend ? 'primary' : 'success'} loading={saving}>
            {isExtend ? 'Save Extended Date' : 'Confirm Renewal'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
