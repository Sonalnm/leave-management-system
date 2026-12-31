import { useEffect, useState } from 'react';
import { Download, TrendingUp, CalendarDays, Users, CheckCircle2 } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { adminService } from '../services/adminService';
import { useToast } from '../hooks/useToast';
import { StatCard } from '../components/StatCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { exportToCSV, extractErrorMessage } from '../utils/formatters';

export const AdminReportsPage = () => {
  const toast = useToast();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await adminService.getReports(year);
        setReport(res);
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to generate leave reports.'));
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year]);

  const handleExportBalances = () => {
    if (!report?.employeeBalances?.length) return;
    const headers = [
      'Employee ID',
      'Name',
      'Email',
      'Department',
      'Designation',
      'Status',
      'Total Allocated',
      'Total Used',
      'Total Remaining',
      'Casual Remaining',
      'Sick Remaining',
      'Earned Remaining',
      'Personal Remaining',
    ];
    const rows = report.employeeBalances.map((emp) => {
      const b = emp.balanceSummary?.breakdown || [];
      const findRem = (key) => b.find((x) => x.key === key)?.remaining ?? 0;
      return [
        emp.employeeId,
        emp.name,
        emp.email,
        emp.department,
        emp.designation,
        emp.isActive ? 'Active' : 'Inactive',
        emp.balanceSummary?.totals?.allocated ?? 0,
        emp.balanceSummary?.totals?.used ?? 0,
        emp.balanceSummary?.totals?.remaining ?? 0,
        findRem('casual'),
        findRem('sick'),
        findRem('earned'),
        findRem('personal'),
      ];
    });
    exportToCSV(`leave-balances-${year}.csv`, headers, rows);
    toast.success('Employee leave balance report exported to CSV.');
  };

  if (loading) return <LoadingSpinner label="Generating leave analytics..." />;

  const summary = report?.summary || {};
  const departmentStats = report?.departmentStats || [];
  const leaveTypeStats = report?.leaveTypeStats || [];
  const monthlyTrend = report?.monthlyTrend || [];
  const employeeBalances = report?.employeeBalances || [];

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Annual Leave Analytics ({year})</h2>
          <p className="text-xs text-slate-500">
            Department utilization, approval trends, and exportable employee balance sheet.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="input-field w-auto min-w-[110px]"
            aria-label="Select report year"
          >
            {[currentYear + 1, currentYear, currentYear - 1, currentYear - 2].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <button type="button" onClick={handleExportBalances} className="btn-primary">
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Requests"
          value={summary.totalRequests ?? 0}
          subtitle={`Submitted in ${year}`}
          icon={CalendarDays}
          accent="indigo"
        />
        <StatCard
          title="Approved Days"
          value={summary.totalApprovedDays ?? 0}
          subtitle="Total leave days taken"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Approval Rate"
          value={`${summary.approvalRate ?? 0}%`}
          subtitle="Of reviewed requests"
          icon={TrendingUp}
          accent="sky"
        />
        <StatCard
          title="Tracked Employees"
          value={summary.totalEmployees ?? 0}
          subtitle="Active & inactive"
          icon={Users}
          accent="slate"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">Monthly Leave Trend</h3>
            <p className="text-xs text-slate-500">Requests submitted vs approved days in {year}</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="requests" name="Applications" fill="#4F46E5" radius={[5, 5, 0, 0]} maxBarSize={22} />
                <Bar dataKey="approvedDays" name="Approved Days" fill="#10B981" radius={[5, 5, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">Department Utilization</h3>
            <p className="text-xs text-slate-500">Approved leave days and requests by department</p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentStats} layout="vertical" margin={{ left: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="department"
                  width={105}
                  tick={{ fill: '#334155', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="approvedDays" name="Approved Days" fill="#4F46E5" radius={[0, 5, 5, 0]} barSize={16} />
                <Bar dataKey="totalRequests" name="Total Requests" fill="#CBD5E1" radius={[0, 5, 5, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Leave Type Summary Table */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-semibold text-slate-900">Leave Type Breakdown</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] divide-y divide-slate-100">
            <thead>
              <tr>
                <th className="table-th">Leave Type</th>
                <th className="table-th">Total Applications</th>
                <th className="table-th">Approved Days</th>
                <th className="table-th">Pending Days</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {leaveTypeStats.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-sm text-slate-500">
                    No leave data recorded for {year}.
                  </td>
                </tr>
              ) : (
                leaveTypeStats.map((t) => (
                  <tr key={t.leaveType} className="hover:bg-slate-50/60">
                    <td className="table-td font-semibold text-slate-900">{t.leaveType}</td>
                    <td className="table-td tabular-nums">{t.totalRequests}</td>
                    <td className="table-td tabular-nums font-semibold text-emerald-600">
                      {t.approvedDays}
                    </td>
                    <td className="table-td tabular-nums font-semibold text-amber-600">
                      {t.pendingDays}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Employee Balances Summary Sheet */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-semibold text-slate-900">Employee Leave Balance Sheet</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] divide-y divide-slate-100">
            <thead>
              <tr>
                <th className="table-th">Employee</th>
                <th className="table-th">Department</th>
                <th className="table-th">Casual</th>
                <th className="table-th">Sick</th>
                <th className="table-th">Earned</th>
                <th className="table-th">Personal</th>
                <th className="table-th">Total Remaining</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {employeeBalances.map((emp) => {
                const breakdown = emp.balanceSummary?.breakdown || [];
                const cellVal = (key) => {
                  const found = breakdown.find((x) => x.key === key);
                  return found ? `${found.remaining}/${found.allocated}` : '0/0';
                };
                return (
                  <tr key={emp._id} className="hover:bg-slate-50/60">
                    <td className="table-td">
                      <p className="font-semibold text-slate-900">{emp.name}</p>
                      <p className="text-xs text-slate-500">{emp.employeeId}</p>
                    </td>
                    <td className="table-td text-slate-600">{emp.department}</td>
                    <td className="table-td tabular-nums">{cellVal('casual')}</td>
                    <td className="table-td tabular-nums">{cellVal('sick')}</td>
                    <td className="table-td tabular-nums">{cellVal('earned')}</td>
                    <td className="table-td tabular-nums">{cellVal('personal')}</td>
                    <td className="table-td tabular-nums font-bold text-brand-700">
                      {emp.balanceSummary?.totals?.remaining ?? 0} /{' '}
                      {emp.balanceSummary?.totals?.allocated ?? 0}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
