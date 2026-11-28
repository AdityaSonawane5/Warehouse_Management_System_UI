import React from 'react';
import { Alert, Center, Loader } from '@mantine/core';
import { ShieldAlert } from 'lucide-react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { useAuth } from './context/AuthContext';
import { AuditDashboardPage } from './pages/AuditDashboardPage';
import { LoginPage } from './pages/LoginPage';
import { ShuttleStatusPage } from './pages/ShuttleStatusPage';
import { UserManagementPage } from './pages/UserManagementPage';
import { WarehouseMapPage } from './pages/WarehouseMapPage';
import type { UserRole } from './types';

function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <Center mih="100vh">
        <Loader />
      </Center>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <Layout>
        <Alert color="red" icon={<ShieldAlert size={18} />} title="Access Denied">
          Your role ({user.role}) does not have permission to view this page.
        </Alert>
      </Layout>
    );
  }

  return <Layout>{children}</Layout>;
}

export default function App() {
  const { user, loading } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={!loading && user ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <WarehouseMapPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/shuttle"
        element={
          <ProtectedRoute>
            <ShuttleStatusPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/audit"
        element={
          <ProtectedRoute allowedRoles={['auditor', 'admin']}>
            <AuditDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/users"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <UserManagementPage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
