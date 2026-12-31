import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { useAuth } from './hooks/useAuth';
import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardLayout } from './layouts/DashboardLayout';

import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { NotFoundPage } from './pages/NotFoundPage';

import { EmployeeDashboard } from './pages/EmployeeDashboard';
import { ApplyLeavePage } from './pages/ApplyLeavePage';
import { LeaveHistoryPage } from './pages/LeaveHistoryPage';
import { LeaveBalancePage } from './pages/LeaveBalancePage';
import { ProfilePage } from './pages/ProfilePage';

import { AdminDashboard } from './pages/AdminDashboard';
import { AdminLeaveRequestsPage } from './pages/AdminLeaveRequestsPage';
import { AdminEmployeesPage } from './pages/AdminEmployeesPage';
import { AdminReportsPage } from './pages/AdminReportsPage';

const RootRedirect = () => {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={isAdmin ? '/admin/dashboard' : '/dashboard'} replace />;
};

const GuestOnlyRoute = ({ children }) => {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  if (loading) return null;
  if (isAuthenticated) {
    return <Navigate to={isAdmin ? '/admin/dashboard' : '/dashboard'} replace />;
  }
  return children;
};

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RootRedirect />} />

            <Route
              path="/login"
              element={
                <GuestOnlyRoute>
                  <LoginPage />
                </GuestOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <GuestOnlyRoute>
                  <RegisterPage />
                </GuestOnlyRoute>
              }
            />

            {/* Employee Protected Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['employee', 'admin']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<EmployeeDashboard />} />
              <Route path="/apply-leave" element={<ApplyLeavePage />} />
              <Route path="/leave-history" element={<LeaveHistoryPage />} />
              <Route path="/leave-balance" element={<LeaveBalancePage />} />
              <Route path="/profile" element={<ProfilePage />} />
            </Route>

            {/* Admin Protected Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="leaves" element={<AdminLeaveRequestsPage />} />
              <Route path="employees" element={<AdminEmployeesPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
