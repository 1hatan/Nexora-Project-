import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';
import AdminLayout from '../layouts/AdminLayout';

import LoginPage from '../pages/auth/LoginPage';
import DashboardPage from '../pages/admin/DashboardPage';
import ClientsPage from '../pages/admin/ClientsPage';
import ClientDetailsPage from '../pages/admin/ClientDetailsPage';
import ProjectsPage from '../pages/admin/ProjectsPage';
import ProjectDetailsPage from '../pages/admin/ProjectDetailsPage';
import PaymentsPage from '../pages/admin/PaymentsPage';
import RenewalsPage from '../pages/admin/RenewalsPage';
import ReportsPage from '../pages/admin/ReportsPage';
import NotificationsPage from '../pages/admin/NotificationsPage';
import SettingsPage from '../pages/admin/SettingsPage';

function AdminPage({ children }) {
  return (
    <ProtectedRoute>
      <AdminLayout>{children}</AdminLayout>
    </ProtectedRoute>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Root opens directly to Admin Login */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Admin Authentication (no public registration) */}
      <Route path="/login" element={<LoginPage />} />

      {/* Protected Admin Console */}
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      <Route path="/admin/dashboard" element={<AdminPage><DashboardPage /></AdminPage>} />
      <Route path="/admin/clients" element={<AdminPage><ClientsPage /></AdminPage>} />
      <Route path="/admin/clients/:id" element={<AdminPage><ClientDetailsPage /></AdminPage>} />
      <Route path="/admin/projects" element={<AdminPage><ProjectsPage /></AdminPage>} />
      <Route path="/admin/projects/:id" element={<AdminPage><ProjectDetailsPage /></AdminPage>} />
      <Route path="/admin/payments" element={<AdminPage><PaymentsPage /></AdminPage>} />
      <Route path="/admin/renewals" element={<AdminPage><RenewalsPage /></AdminPage>} />
      <Route path="/admin/reports" element={<AdminPage><ReportsPage /></AdminPage>} />
      <Route path="/admin/notifications" element={<AdminPage><NotificationsPage /></AdminPage>} />
      <Route path="/admin/settings" element={<AdminPage><SettingsPage /></AdminPage>} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
