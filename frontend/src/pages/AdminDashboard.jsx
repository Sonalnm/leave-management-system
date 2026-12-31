import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  UserCheck,
  ArrowRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { adminService } from '../services/adminService';
import { useToast } from '../hooks/useToast';
import { StatCard } from '../components/StatCard';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';
import { extractErrorMessage, formatDate, getInitials } from '../utils/formatters';

export const AdminDashboard = () => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await adminService.getDashboard();
        setData(res);
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to load admin dashboard.'));
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <LoadingSpinner label="Loading organization analytics..." />;

  const stats = data?.stats || {};
  const monthlyData = data?.charts?.monthlyApplications || [];
  const pieData = (data?.charts?.statusDistribution || []).filter((item) => item.value > 0);
  const recentLeaves = data?.recentLeaves || [];
  const employeesOverview = data?.employeesOverview || [];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Total Employees"
          value={stats.totalEmployees ?? 0}
          subtitle={`${stats.activeEmployees ?? 0} active`}
          icon={Users}
          accent="indigo"
        />
        <StatCard
          title="Total Requests"
          value={stats.totalRequests ?? 0}
          subtitle="All time"
          icon={ClipboardList}
          accent="sky"
        />
        <StatCard
          title="Pending"
          value={stats.pendingRequests ?? 0}
          subtitle="Needs review"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Approved"
          value={stats.approvedRequests ?? 0}
          subtitle="Granted leaves"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Rejected"
          value={stats.rejectedRequests ?? 0}
          subtitle="Declined"
          icon={XCircle}
          accent="rose"
        />
        <StatCard
          title="On Leave Today"
          value={stats.employeesOnLeave ?? 0}
          subtitle="Approved & active"
          icon={UserCheck}
          accent="slate"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Bar Chart */}
        <div className="card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Monthly Leave Applications
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Last 6 months breakdown by approval status
              </p>
            </div>
            <Link
              to="/admin/reports"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              Full Reports
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="month"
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
                <Bar dataKey="approved" name="Approved" fill="#10B981" radius={[5, 5, 0, 0]} maxBarSize={24} />
                <Bar dataKey="pending" name="Pending" fill="#F59E0B" radius={[5, 5, 0, 0]} maxBarSize={24} />
                <Bar dataKey="rejected" name="Rejected" fill="#EF4444" radius={[5, 5, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Distribution Pie Chart */}
        <div className="card p-6 flex flex-col">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              Leave Status Distribution
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Proportion of all submitted requests</p>
          </div>
          {pieData.length === 0 ? (
            <EmptyState title="No data yet" description="Leave statistics will appear here." />
          ) : (
            <div className="h-72 w-full flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="46%"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                      fontSize: '12px',
                    }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Tables Row */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Recent Leave Applications */}
        <div className="card overflow-hidden xl:col-span-3">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Recent Leave Applications</h3>
              <p className="text-xs text-slate-500 mt-0.5">Latest employee submissions</p>
            </div>
            <Link
              to="/admin/leaves?status=Pending"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              Review Pending
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentLeaves.length === 0 ? (
            <EmptyState title="No leave requests" description="No applications have been submitted." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] divide-y divide-slate-100">
                <thead>
                  <tr>
                    <th className="table-th">Employee</th>
                    <th className="table-th">Type</th>
                    <th className="table-th">Dates</th>
                    <th className="table-th">Days</th>
                    <th className="table-th">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {recentLeaves.map((lv) => (
                    <tr key={lv._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="table-td">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                            {getInitials(lv.employeeId?.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {lv.employeeId?.name || 'Unknown'}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                              {lv.employeeId?.department}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="table-td whitespace-nowrap font-medium text-slate-800">
                        {lv.leaveType}
                      </td>
                      <td className="table-td whitespace-nowrap tabular-nums text-xs text-slate-600">
                        {formatDate(lv.startDate)} – {formatDate(lv.endDate)}
                      </td>
                      <td className="table-td tabular-nums font-semibold">{lv.numberOfDays}</td>
                      <td className="table-td">
                        <StatusBadge status={lv.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Employee Leave Overview */}
        <div className="card overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Employee Leave Overview</h3>
              <p className="text-xs text-slate-500 mt-0.5">Remaining annual balance</p>
            </div>
            <Link
              to="/admin/employees"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              View Team
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {employeesOverview.map((emp) => {
              const totals = emp.balanceSummary?.totals || { allocated: 0, used: 0, remaining: 0 };
              const pct =
                totals.allocated > 0
                  ? Math.min(100, Math.round((totals.used / totals.allocated) * 100))
                  : 0;
              return (
                <div key={emp._id} className="px-6 py-3.5 hover:bg-slate-50/70 transition-colors">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate flex items-center gap-2">
                        {emp.name}
                        {!emp.isActive && (
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                            Inactive
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{emp.department}</p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-sm font-bold text-slate-900">{totals.remaining}d</p>
                      <p className="text-[11px] text-slate-400">
                        {totals.used}/{totals.allocated} used
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-brand-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
