import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarPlus,
  History,
  PieChart,
  UserCircle,
  ClipboardList,
  Users,
  BarChart3,
  LogOut,
  Menu,
  X,
  CalendarCheck2,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getInitials } from '../utils/formatters';
import { ConfirmDialog } from '../components/ConfirmDialog';

const EMPLOYEE_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/apply-leave', label: 'Apply Leave', icon: CalendarPlus },
  { to: '/leave-history', label: 'My Leave History', icon: History },
  { to: '/leave-balance', label: 'Leave Balance', icon: PieChart },
  { to: '/profile', label: 'Profile', icon: UserCircle },
];

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/leaves', label: 'Leave Requests', icon: ClipboardList },
  { to: '/admin/employees', label: 'Employee Management', icon: Users },
  { to: '/admin/reports', label: 'Leave Reports', icon: BarChart3 },
];

const PAGE_TITLES = {
  '/dashboard': { title: 'Employee Dashboard', subtitle: 'Overview of your leaves & annual balance' },
  '/apply-leave': { title: 'Apply for Leave', subtitle: 'Submit a new leave request for approval' },
  '/leave-history': { title: 'My Leave History', subtitle: 'Track all submitted, approved, and rejected requests' },
  '/leave-balance': { title: 'Leave Balance', subtitle: 'Detailed allocation, usage, and remaining days' },
  '/profile': { title: 'My Profile', subtitle: 'Manage your personal and employment details' },
  '/admin/dashboard': { title: 'Admin Dashboard', subtitle: 'Organization-wide leave analytics and overview' },
  '/admin/leaves': { title: 'Leave Requests', subtitle: 'Review, approve, or reject employee leave requests' },
  '/admin/employees': { title: 'Employee Management', subtitle: 'Add, update, and manage team accounts and allocations' },
  '/admin/reports': { title: 'Leave Reports', subtitle: 'Department utilization, trends, and CSV exports' },
};

export const DashboardLayout = () => {
  const { user, isAdmin, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const navItems = isAdmin ? ADMIN_NAV : EMPLOYEE_NAV;
  const headerMeta = PAGE_TITLES[location.pathname] || {
    title: 'PulseLeave',
    subtitle: 'Enterprise Leave Management System',
  };

  const handleLogoutConfirm = () => {
    logout();
    setLogoutOpen(false);
    toast.success('You have been logged out securely.');
    navigate('/login', { replace: true });
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-navy-900 text-slate-300">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <CalendarCheck2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-white">PulseLeave</p>
            <p className="text-[11px] font-medium text-slate-400">
              {isAdmin ? 'Admin Console' : 'Employee Portal'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          {isAdmin ? 'Administration' : 'Workspace'}
        </p>
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`
            }
          >
            <Icon className="h-4.5 w-4.5 shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Bottom User Card & Logout */}
      <div className="p-3 border-t border-slate-800/80 space-y-2">
        <div className="flex items-center gap-3 rounded-xl bg-slate-800/60 px-3 py-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold ring-1 ring-brand-500/30">
            {getInitials(user?.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
            <p className="text-xs text-slate-400 truncate flex items-center gap-1">
              {isAdmin && <ShieldCheck className="h-3 w-3 text-emerald-400 shrink-0" />}
              {user?.designation || user?.role}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-rose-500/15 hover:text-rose-300 transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col z-30">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative flex w-72 max-w-[85vw] flex-col z-50 shadow-2xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 backdrop-blur-md px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">
                {headerMeta.title}
              </h1>
              <p className="hidden sm:block text-xs text-slate-500 truncate">
                {headerMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              <span className={`h-2 w-2 rounded-full ${isAdmin ? 'bg-indigo-500' : 'bg-emerald-500'}`} />
              {isAdmin ? 'Administrator' : user?.department || 'Employee'}
            </span>
            <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-slate-200">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-white text-xs font-bold">
                {getInitials(user?.name)}
              </div>
              <div className="text-left leading-tight">
                <p className="text-xs font-semibold text-slate-900">{user?.name}</p>
                <p className="text-[11px] text-slate-500">{user?.employeeId}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        isOpen={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={handleLogoutConfirm}
        title="Sign Out"
        message="Are you sure you want to log out of your PulseLeave account?"
        confirmLabel="Yes, Logout"
        variant="danger"
      />
    </div>
  );
};
