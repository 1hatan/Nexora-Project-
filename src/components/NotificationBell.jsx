import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, CheckCheck } from 'lucide-react';
import { notificationsApi } from '../services/api';
import { formatDateTime } from '../utils/format';

export default function NotificationBell({ onUnreadChange }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const ref = useRef(null);
  const navigate = useNavigate();

  const loadNotifications = async () => {
    try {
      const res = await notificationsApi.list({ limit: 8 });
      setItems(res.data || []);
      const count = res.meta?.unreadCount || 0;
      setUnreadCount(count);
      if (onUnreadChange) onUnreadChange(count);
    } catch {
      // Quietly ignore polling errors
    }
  };

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const handleMarkRead = async (item) => {
    try {
      if (!item.is_read) {
        await notificationsApi.markRead(item.id);
        await loadNotifications();
      }
      setOpen(false);
      if (item.project_id) {
        navigate(`/admin/projects/${item.project_id}`);
      } else {
        navigate('/admin/notifications');
      }
    } catch {
      // no-op
    }
  };

  const handleMarkAll = async () => {
    try {
      await notificationsApi.markAllRead();
      await loadNotifications();
    } catch {
      // no-op
    }
  };

  return (
    <div className="notif-wrapper" ref={ref}>
      <motion.button
        type="button"
        className={`notif-btn ${unreadCount > 0 ? 'has-unread' : ''}`}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => {
          setOpen((v) => !v);
          if (!open) loadNotifications();
        }}
      >
        <motion.span
          style={{ display: 'inline-flex' }}
          animate={unreadCount > 0 ? { rotate: [0, -10, 10, -6, 6, 0] } : { rotate: 0 }}
          transition={
            unreadCount > 0
              ? { duration: 0.7, repeat: Infinity, repeatDelay: 6, ease: 'easeInOut' }
              : { duration: 0.2 }
          }
        >
          <Bell size={18} />
        </motion.span>
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.span
              key={unreadCount}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 520, damping: 24 }}
              className="notif-dot"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="notif-dropdown"
            role="menu"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
              <strong style={{ fontSize: 14 }}>Notifications</strong>
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ height: 28, padding: '0 8px' }}
                  onClick={handleMarkAll}
                >
                  <CheckCheck size={14} /> Mark all read
                </button>
              )}
            </div>
            <div style={{ maxHeight: 340, overflowY: 'auto' }}>
              {items.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13.5 }}>
                  You are all caught up. No notifications yet.
                </div>
              ) : (
                items.map((n, idx) => (
                  <motion.div
                    key={n.id}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.03, duration: 0.18 }}
                    className={`notif-item ${!n.is_read ? 'unread' : ''}`}
                    onClick={() => handleMarkRead(n)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ fontWeight: 500, fontSize: 13.5 }}>{n.title}</span>
                      {!n.is_read && (
                        <span style={{ width: 7, height: 7, borderRadius: 99, background: 'var(--cyan)', flexShrink: 0, marginTop: 6 }} />
                      )}
                    </div>
                    <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 3 }}>{n.message}</p>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 5 }}>{formatDateTime(n.created_at)}</div>
                  </motion.div>
                ))
              )}
            </div>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ width: '100%', borderRadius: 0, borderTop: '1px solid var(--border)' }}
              onClick={() => {
                setOpen(false);
                navigate('/admin/notifications');
              }}
            >
              View all notifications
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
