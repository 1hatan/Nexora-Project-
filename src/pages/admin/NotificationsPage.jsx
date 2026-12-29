import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Check } from 'lucide-react';
import { notificationsApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { formatDateTime } from '../../utils/format';

const TYPE_MAP = {
  upcoming_renewal: { status: 'upcoming', label: 'Upcoming Renewal' },
  due_today: { status: 'due_today', label: 'Due Today' },
  expired: { status: 'expired', label: 'Expired' },
  payment: { status: 'paid', label: 'Payment' },
  activity: { status: 'renewed', label: 'Activity' },
  system: { status: 'archived', label: 'System' }
};

export default function NotificationsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('all');
  const [type, setType] = useState('');
  const [loading, setLoading] = useState(true);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationsApi.list({
        filter: filter === 'all' ? undefined : filter,
        type: type || undefined,
        limit: 80
      });
      setItems(res.data || []);
      setUnreadCount(res.meta?.unreadCount || 0);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [filter, type, toast]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const markRead = async (id) => {
    try {
      await notificationsApi.markRead(id);
      toast.success('Notification marked as read.');
      loadItems();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const markAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      toast.success('All notifications marked as read.');
      loadItems();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Notifications Center</h2>
          <p>{unreadCount} unread alert{unreadCount === 1 ? '' : 's'} across renewals, payments, and admin activities.</p>
        </div>
        {unreadCount > 0 && (
          <Button variant="secondary" icon={CheckCheck} onClick={markAllRead}>
            Mark All as Read
          </Button>
        )}
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="tabs" style={{ marginBottom: 0 }}>
            {['all', 'unread', 'read'].map((f) => (
              <button
                key={f}
                type="button"
                className={`tab-btn ${filter === f ? 'active' : ''}`}
                onClick={() => setFilter(f)}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <select
            className="form-control"
            style={{ width: 'auto', minHeight: 38 }}
            aria-label="Filter notifications by type"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">All Categories</option>
            <option value="upcoming_renewal">Upcoming Renewals</option>
            <option value="due_today">Due Today</option>
            <option value="expired">Expired Services</option>
            <option value="payment">Payments</option>
            <option value="activity">Admin Activities</option>
          </select>
        </div>

        {loading ? (
          <TableSkeleton rows={5} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications here"
            description="Automated renewal reminders, payment updates, and admin alerts will appear here."
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {items.map((n) => {
              const badge = TYPE_MAP[n.type] || TYPE_MAP.system;
              return (
                <div
                  key={n.id}
                  style={{
                    padding: '15px 18px',
                    borderRadius: 12,
                    border: `1px solid ${!n.is_read ? 'rgba(56,189,248,0.38)' : 'var(--border)'}`,
                    background: !n.is_read ? 'rgba(37,99,235,0.08)' : 'var(--bg-input)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 16,
                    flexWrap: 'wrap'
                  }}
                >
                  <div style={{ flex: 1, minWidth: 240 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
                      <Badge status={badge.status} label={badge.label} />
                      <strong style={{ fontSize: 14.5 }}>{n.title}</strong>
                      {!n.is_read && <span className="badge badge-blue">Unread</span>}
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 13.5 }}>{n.message}</p>
                    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 6, fontSize: 12, color: 'var(--text-muted)' }}>
                      <span>{formatDateTime(n.created_at)}</span>
                      {n.project_id && (
                        <Link to={`/admin/projects/${n.project_id}`} style={{ color: 'var(--cyan)' }}>
                          Open Project →
                        </Link>
                      )}
                      {n.client_id && (
                        <Link to={`/admin/clients/${n.client_id}`} style={{ color: 'var(--cyan)' }}>
                          View Client →
                        </Link>
                      )}
                    </div>
                  </div>
                  {!n.is_read && (
                    <Button variant="secondary" size="sm" icon={Check} onClick={() => markRead(n.id)}>
                      Mark as Read
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
