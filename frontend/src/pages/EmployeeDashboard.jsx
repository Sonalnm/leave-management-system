import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarPlus,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  Wallet,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { employeeService } from '../services/employeeService';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';
import { LeaveDetailModal } from '../components/LeaveDetailModal';
import { LEAVE_TYPE_COLORS } from '../utils/constants';
import { extractErrorMessage, formatDate } from '../utils/formatters';

export const EmployeeDashboard = () => {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedLeave, setSelectedLeave] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await employeeService.getLeaveBalance();
        setData(res);
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to load dashboard data.'));
      } finally {
        setLoading(false);
      }
    };
    load();
    refreshUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;

  const totals = data?.balanceSummary?.totals || {
    allocated: 0,
    used: 0,
    remaining: 0,
    pending: 0,
  };
  const breakdown = data?.balanceSummary?.breakdown || [];
  const stats = data?.requestStats || {
    pending: 0,
    approved: 0,
    rejected: 0,
    total: 0,
  };
  const recentLeaves = data?.recentLeaves || [];

  const chartData = breakdown.map((item) => ({
    name: item.label.replace(' Leave', ''),
    Used: item.used,
    Remaining: item.remaining,
    Pending: item.pending,
  }));

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-navy-900 via-brand-950 to-brand-900 p-6 sm:p-8 text-white shadow-card">
        <div
          className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-brand-500/20 blur-3xl pointer-events-none"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">
              {user?.department} • {user?.employeeId}
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight">
              Welcome back, {firstName}!
            </h2>
            <p className="mt-1.5 text-sm text-slate-300 max-w-xl">
              You have{' '}
              <span className="font-semibold text-white tabular-nums">
                {totals.remaining} days
              </span>{' '}
              of leave remaining this year
              {stats.pending > 0
                ? ` and ${stats.pending} request${stats.pending > 1 ? 's' : ''} awaiting review.`
                : '.'}
            </p>
          </div>
          <Link
            to="/apply-leave"
            className="btn bg-white text-navy-900 hover:bg-indigo-50 font-semibold shadow-sm shrink-0 self-start sm:self-center"
          >
            <CalendarPlus className="h-4 w-4 text-brand-600" />
            Apply for Leave
          </Link>
        </div>
      </div>

      {/* Statistic Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Annual Allocation"
          value={totals.allocated}
          subtitle="Total leave days"
          icon={CalendarCheck}
          accent="indigo"
        />
        <StatCard
          title="Used Days"
          value={totals.used}
          subtitle="Approved leaves"
          icon={CalendarClock}
          accent="sky"
        />
        <StatCard
          title="Remaining"
          value={totals.remaining}
          subtitle="Available balance"
          icon={Wallet}
          accent="emerald"
        />
        <StatCard
          title="Pending"
          value={stats.pending}
          subtitle={`${totals.pending} day(s) awaiting`}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Approved"
          value={stats.approved}
          subtitle="Requests approved"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Rejected"
          value={stats.rejected}
          subtitle="Requests declined"
          icon={XCircle}
          accent="rose"
        />
      </div>

      {/* Balance Visualization */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Progress Bars */}
        <div className="card p-5 sm:p-6 lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Leave Balance Breakdown</h3>
              <p className="text-xs text-slate-500 mt-0.5">Remaining vs allocated days</p>
            </div>
            <Link
              to="/leave-balance"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              Details
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-5 flex-1">
            {breakdown.map((item) => {
              const color = LEAVE_TYPE_COLORS[item.leaveType] || LEAVE_TYPE_COLORS['Casual Leave'];
              const pctUsed =
                item.allocated > 0 ? Math.min(100, Math.round((item.used / item.allocated) * 100)) : 0;
              return (
                <div key={item.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800">{item.label}</span>
                    <span className="text-xs font-semibold text-slate-600 tabular-nums">
                      <span className="text-slate-900">{item.remaining}</span> / {item.allocated} left
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${color.bar}`}
                      style={{ width: `${pctUsed}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                    <span>{item.used} used</span>
                    {item.pending > 0 ? (
                      <span className="text-amber-600 font-medium">{item.pending} pending</span>
                    ) : (
                      <span>{100 - pctUsed}% available</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recharts Bar Chart */}
        <div className="card p-5 sm:p-6 lg:col-span-3">
          <div className="mb-5">
            <h3 className="text-base font-semibold text-slate-900">Annual Quota Overview</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Used, pending, and remaining days by leave category
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                    fontSize: '12px',
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="Remaining" fill="#4F46E5" radius={[6, 6, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Used" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={36} />
                <Bar dataKey="Pending" fill="#F59E0B" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Leave Requests */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Recent Leave Requests</h3>
            <p className="text-xs text-slate-500 mt-0.5">Your latest 5 applications</p>
          </div>
          <Link
            to="/leave-history"
            className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
          >
            View All History
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentLeaves.length === 0 ? (
          <EmptyState
            title="No leave requests yet"
            description="When you apply for leave, your recent requests and approval status will appear here."
            action={
              <Link to="/apply-leave" className="btn-primary text-xs">
                <CalendarPlus className="h-4 w-4" />
                Apply for Leave
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] divide-y divide-slate-100">
              <thead>
                <tr>
                  <th className="table-th">Leave Type</th>
                  <th className="table-th">Dates</th>
                  <th className="table-th">Days</th>
                  <th className="table-th">Applied On</th>
                  <th className="table-th">Status</th>
                  <th className="table-th text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {recentLeaves.map((leave) => (
                  <tr key={leave._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="table-td font-semibold text-slate-900">{leave.leaveType}</td>
                    <td className="table-td tabular-nums whitespace-nowrap">
                      {formatDate(leave.startDate)} – {formatDate(leave.endDate)}
                    </td>
                    <td className="table-td font-medium tabular-nums">
                      {leave.numberOfDays} {leave.numberOfDays === 1 ? 'day' : 'days'}
                    </td>
                    <td className="table-td text-slate-500 whitespace-nowrap">
                      {formatDate(leave.appliedAt)}
                    </td>
                    <td className="table-td">
                      <StatusBadge status={leave.status} />
                    </td>
                    <td className="table-td text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedLeave(leave)}
                        className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <LeaveDetailModal
        leave={selectedLeave}
        isOpen={Boolean(selectedLeave)}
        onClose={() => setSelectedLeave(null)}
      />
    </div>
  );
};
