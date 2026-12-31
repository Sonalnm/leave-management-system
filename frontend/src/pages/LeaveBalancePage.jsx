import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Info } from 'lucide-react';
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
import { employeeService } from '../services/employeeService';
import { useToast } from '../hooks/useToast';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { LEAVE_TYPE_COLORS } from '../utils/constants';
import { extractErrorMessage } from '../utils/formatters';

export const LeaveBalancePage = () => {
  const toast = useToast();
  const [balanceSummary, setBalanceSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await employeeService.getLeaveBalance();
        setBalanceSummary(res.balanceSummary);
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to load leave balances.'));
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <LoadingSpinner label="Calculating leave balances..." />;

  const breakdown = balanceSummary?.breakdown || [];
  const totals = balanceSummary?.totals || { allocated: 0, used: 0, remaining: 0, pending: 0 };

  const chartData = breakdown.map((item) => ({
    category: item.label.replace(' Leave', ''),
    Allocated: item.allocated,
    Used: item.used,
    Remaining: item.remaining,
    Pending: item.pending,
  }));

  return (
    <div className="space-y-6">
      {/* Summary Header Card */}
      <div className="card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 flex-1">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Allocated
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
              {totals.allocated} <span className="text-sm font-medium text-slate-400">days</span>
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Used
            </p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-600 tabular-nums">
              {totals.used} <span className="text-sm font-medium text-slate-400">days</span>
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Remaining
            </p>
            <p className="mt-1 text-2xl font-extrabold text-brand-600 tabular-nums">
              {totals.remaining} <span className="text-sm font-medium text-slate-400">days</span>
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pending Approval
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-600 tabular-nums">
              {totals.pending} <span className="text-sm font-medium text-slate-400">days</span>
            </p>
          </div>
        </div>
        <Link to="/apply-leave" className="btn-primary shrink-0 self-start sm:self-center">
          <CalendarPlus className="h-4 w-4" />
          Apply Leave
        </Link>
      </div>

      {/* Category Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {breakdown.map((item) => {
          const colors = LEAVE_TYPE_COLORS[item.leaveType] || LEAVE_TYPE_COLORS['Casual Leave'];
          const usedPct =
            item.allocated > 0 ? Math.min(100, Math.round((item.used / item.allocated) * 100)) : 0;
          const pendingPct =
            item.allocated > 0
              ? Math.min(100 - usedPct, Math.round((item.pending / item.allocated) * 100))
              : 0;

          return (
            <div key={item.key} className="card-hover p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${colors.soft} ${colors.text} ${colors.ring}`}
                  >
                    {item.leaveType}
                  </span>
                  <p className="mt-3 text-3xl font-extrabold text-slate-900 tabular-nums">
                    {item.remaining}
                    <span className="ml-1.5 text-sm font-medium text-slate-500">
                      days remaining
                    </span>
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-400 tabular-nums">
                  {usedPct}% used
                </span>
              </div>

              <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden flex">
                <div
                  className={`h-full transition-all duration-500 ${colors.bar}`}
                  style={{ width: `${usedPct}%` }}
                  title={`Used: ${item.used} days`}
                />
                {pendingPct > 0 && (
                  <div
                    className="h-full bg-amber-400 transition-all duration-500"
                    style={{ width: `${pendingPct}%` }}
                    title={`Pending: ${item.pending} days`}
                  />
                )}
              </div>

              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100 text-center">
                <div>
                  <p className="text-[11px] font-medium text-slate-500">Allocated</p>
                  <p className="text-sm font-bold text-slate-900 tabular-nums">{item.allocated}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">Used</p>
                  <p className="text-sm font-bold text-emerald-600 tabular-nums">{item.used}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">Pending</p>
                  <p className="text-sm font-bold text-amber-600 tabular-nums">{item.pending}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-slate-500">Available</p>
                  <p className="text-sm font-bold text-brand-600 tabular-nums">
                    {item.availableAfterPending}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Chart */}
      <div className="card p-6">
        <div className="mb-5">
          <h3 className="text-base font-semibold text-slate-900">Allocation vs Utilization</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Visual comparison across all annual leave categories
          </p>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} barGap={6}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="category"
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
              <Bar dataKey="Allocated" fill="#CBD5E1" radius={[6, 6, 0, 0]} maxBarSize={32} />
              <Bar dataKey="Remaining" fill="#4F46E5" radius={[6, 6, 0, 0]} maxBarSize={32} />
              <Bar dataKey="Used" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={32} />
              <Bar dataKey="Pending" fill="#F59E0B" radius={[6, 6, 0, 0]} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
        <Info className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
        <p>
          Leave balances are calculated server-side and stored in MongoDB. Pending and rejected
          applications never deduct from your used leave balance. Only administrator-approved leaves
          are deducted, and authorized cancellations automatically restore your days.
        </p>
      </div>
    </div>
  );
};
