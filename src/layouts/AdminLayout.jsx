import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  CreditCard,
  RefreshCw,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  ShieldCheck
} from 'lucide-react';
import Logo from '../components/Logo';
import NotificationBell from '../components/NotificationBell';
import ConfirmDialog from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';

const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/clients', label: 'Clients', icon: Users },
  { to: '/admin/projects', label: 'Projects', icon: Briefcase },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/renewals', label: 'Renewals', icon: RefreshCw },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/notifications', label: 'Alerts', icon: Bell },
  { to: '/admin/settings', label: 'Settings', icon: Settings }
];

function getPageMeta(pathname) {
  if (pathname.startsWith('/admin/clients/')) return { title: 'Client Details', crumb: 'Clients · Profile' };
  if (pathname.startsWith('/admin/clients')) return { title: 'Clients', crumb: 'Workspace · Clients' };
  if (pathname.startsWith('/admin/projects/')) return { title: 'Project Details', crumb: 'Projects · Details' };
  if (pathname.startsWith('/admin/projects')) return { title: 'Projects & Services', crumb: 'Workspace · Projects' };
  if (pathname.startsWith('/admin/payments')) return { title: 'Payments', crumb: 'Workspace · Payments' };
  if (pathname.startsWith('/admin/renewals')) return { title: 'Renewals & Reminders', crumb: 'Workspace · Renewals' };
  if (pathname.startsWith('/admin/reports')) return { title: 'Reports & Analytics', crumb: 'Workspace · Reports' };
  if (pathname.startsWith('/admin/notifications')) return { title: 'Notifications', crumb: 'Workspace · Alerts' };
  if (pathname.startsWith('/admin/settings')) return { title: 'Settings', crumb: 'Workspace · Settings' };
  return { title: 'Dashboard', crumb: 'Workspace · Overview' };
}

function getInitials(name = 'Admin') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('') || 'A';
}

export default function AdminLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const profileRef = useRef(null);
  const { admin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const meta = getPageMeta(location.pathname);
  const roleLabel = admin?.role === 'super_admin' ? 'Super Admin' : 'Administrator';

  useEffect(() => {
    const onOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const handleConfirmLogout = async () => {
    await logout();
    toast.info('You have been logged out securely.');
    navigate('/login', { replace: true });
  };

  return (
    <div className={`admin-shell ${collapsed ? 'is-sidebar-collapsed' : ''}`}>
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            className="sidebar-backdrop open"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`} aria-label="Admin navigation">
        <div className="sidebar-header">
          {collapsed ? (
            <button
              type="button"
              className="nx-collapse-logo-btn"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <Logo size={34} showText={false} />
            </button>
          ) : (
            <Logo size={36} showTagline />
          )}
          <button
            type="button"
            className="btn btn-ghost btn-icon desktop-collapse-btn"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={() => setCollapsed((v) => !v)}
            style={collapsed ? { display: 'none' } : undefined}
          >
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon mobile-menu-btn"
            aria-label="Close navigation menu"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const isActive = location.pathname === to || (to !== '/admin/dashboard' && location.pathname.startsWith(`${to}/`));
            return (
              <NavLink
                key={to}
                to={to}
                title={label}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    className="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    aria-hidden="true"
                  />
                )}
                <Icon size={18} className="nav-item-icon" aria-hidden="true" />
                {!collapsed && <span className="nav-item-label truncate">{label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {collapsed && (
            <button
              type="button"
              className="nav-item"
              title="Expand sidebar"
              aria-label="Expand sidebar"
              onClick={() => setCollapsed(false)}
              style={{ marginBottom: 4 }}
            >
              <PanelLeftOpen size={18} className="nav-item-icon" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="nav-item nav-logout"
            title="Logout"
            onClick={() => setLogoutOpen(true)}
          >
            <LogOut size={18} className="nav-item-icon" aria-hidden="true" />
            {!collapsed && <span className="nav-item-label">Logout</span>}
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-secondary btn-icon mobile-menu-btn"
              aria-label="Open navigation menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={18} />
            </button>
            <div style={{ minWidth: 0 }}>
              <div className="breadcrumb truncate">{meta.crumb}</div>
            </div>
          </div>

          <div className="topbar-right">
            <motion.button
              type="button"
              className="notif-btn"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.94 }}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              onClick={toggleTheme}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ rotate: -40, opacity: 0, scale: 0.7 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 40, opacity: 0, scale: 0.7 }}
                  transition={{ duration: 0.16 }}
                  style={{ display: 'inline-flex' }}
                >
                  {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
                </motion.span>
              </AnimatePresence>
            </motion.button>

            <NotificationBell />

            {/* Admin Profile Dropdown */}
            <div className="nx-profile-wrap" ref={profileRef}>
              <motion.button
                type="button"
                className="nx-profile-btn"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                onClick={() => setProfileOpen((v) => !v)}
              >
                <span className="nx-avatar" aria-hidden="true">
                  {getInitials(admin?.full_name)}
                </span>
                <span className="nx-profile-meta">
                  <span className="nx-profile-name truncate">{admin?.full_name || 'Admin'}</span>
                  <span className="nx-profile-role truncate">{roleLabel}</span>
                </span>
                <ChevronDown
                  size={15}
                  className={`nx-profile-caret ${profileOpen ? 'is-open' : ''}`}
                  aria-hidden="true"
                />
              </motion.button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    className="nx-profile-menu"
                    role="menu"
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <div className="nx-profile-menu-head">
                      <div style={{ fontWeight: 600, fontSize: 13.5 }}>{admin?.full_name || 'Administrator'}</div>
                      <div className="cell-secondary truncate">{admin?.email || 'admin@nexora.io'}</div>
                      <div className="nx-profile-menu-role">
                        <ShieldCheck size={12} aria-hidden="true" />
                        <span>{roleLabel}</span>
                      </div>
                    </div>
                    <div className="nx-profile-menu-list">
                      <button
                        type="button"
                        role="menuitem"
                        className="nx-menu-item"
                        onClick={() => {
                          setProfileOpen(false);
                          navigate('/admin/settings');
                        }}
                      >
                        <Settings size={15} aria-hidden="true" />
                        <span>Account Settings</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className="nx-menu-item"
                        onClick={() => {
                          setProfileOpen(false);
                          navigate('/admin/reports');
                        }}
                      >
                        <BarChart3 size={15} aria-hidden="true" />
                        <span>Reports & Analytics</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className="nx-menu-item"
                        onClick={() => {
                          setProfileOpen(false);
                          navigate('/admin/notifications');
                        }}
                      >
                        <Bell size={15} aria-hidden="true" />
                        <span>All Notifications</span>
                      </button>
                    </div>
                    <div className="nx-profile-menu-foot">
                      <button
                        type="button"
                        role="menuitem"
                        className="nx-menu-item is-danger"
                        onClick={() => {
                          setProfileOpen(false);
                          setLogoutOpen(true);
                        }}
                      >
                        <LogOut size={15} aria-hidden="true" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="admin-content">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      <ConfirmDialog
        isOpen={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={handleConfirmLogout}
        title="Sign Out of NEXORA"
        message="Are you sure you want to end your current admin session?"
        confirmLabel="Logout"
        variant="danger"
      />
    </div>
  );
}
