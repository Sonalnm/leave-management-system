import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  CheckCircle2,
  XCircle,
  Eye,
  RotateCcw,
  CalendarDays,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import { adminService } from '../services/adminService';
import { useToast } from '../hooks/useToast';
import { useDebounce } from '../hooks/useDebounce';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';
import { LeaveDetailModal } from '../components/LeaveDetailModal';
import { RejectLeaveModal } from '../components/RejectLeaveModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LEAVE_STATUSES, LEAVE_TYPES } from '../utils/constants';
import { extractErrorMessage, formatDate, getInitials } from '../utils/formatters';

const BALANCE_KEY_BY_TYPE = {
  'Casual Leave': 'casual',
  'Sick Leave': 'sick',
  'Earned Leave': 'earned',
  'Personal Leave': 'personal',
};

const getRemainingForLeave = (leave) => {
  if (!leave) return null;
  const key = BALANCE_KEY_BY_TYPE[leave.leaveType];
  const balances = leave.employeeId?.leaveBalances;
  if (!key || !balances || !balances[key]) return null;
  const allocated = Number(balances[key].allocated) || 0;
  const used = Number(balances[key].used) || 0;
  return { allocated, used, remaining: Math.max(0, allocated - used) };
};

export const AdminLeaveRequestsPage = () => {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get('status');

  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [stats, setStats] = useState({
    totalRequests: 0,
    pendingRequests: 0,
    approvedRequests: 0,
    rejectedRequests: 0,
    cancelledRequests: 0,
  });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState(
    initialStatus && LEAVE_STATUSES.includes(initialStatus) ? initialStatus : 'All'
  );
  const [typeFilter, setTypeFilter] = useState('All');
  const [employeeFilter, setEmployeeFilter] = useState('All');

  const [selectedLeave, setSelectedLeave] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);
  const [approveRemarks, setApproveRemarks] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const res = await adminService.getDashboard();
      if (res?.stats) {
        setStats(res.stats);
      }
    } catch {
      // Non-blocking secondary refresh
    }
  }, []);

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getLeaves({
        search: debouncedSearch || undefined,
        status: statusFilter,
        leaveType: typeFilter,
        employeeId: employeeFilter,
      });
      setLeaves(res.leaves || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to fetch leave requests.'));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, statusFilter, typeFilter, employeeFilter]);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves]);

  useEffect(() => {
    loadStats();
    adminService
      .getEmployees({ role: 'employee' })
      .then((res) => setEmployees(res.employees || []))
      .catch(() => {});
  }, [loadStats]);

  const handleStatusChange = (nextStatus) => {
    setStatusFilter(nextStatus);
    if (nextStatus === 'All') {
      searchParams.delete('status');
    } else {
      searchParams.set('status', nextStatus);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const openApproveDialog = (leave) => {
    setSelectedLeave(null);
    setApproveRemarks('');
    setApproveTarget(leave);
  };

  const openRejectModal = (leave) => {
    setSelectedLeave(null);
    setRejectTarget(leave);
  };

  const openCancelDialog = (leave) => {
    setSelectedLeave(null);
    setCancelReason('');
    setCancelTarget(leave);
  };

  const refreshAll = async () => {
    await Promise.all([loadLeaves(), loadStats()]);
  };

  const handleApproveConfirm = async () => {
    if (!approveTarget) return;
    setProcessing(true);
    try {
      const res = await adminService.approveLeave(approveTarget._id, approveRemarks.trim());
      toast.success(res.message || 'Leave request approved and balance deducted.');
      setApproveTarget(null);
      setApproveRemarks('');
      await refreshAll();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to approve leave request.'));
    } finally {
      setProcessing(false);
    }
  };

  const handleRejectConfirm = async (remarks) => {
    if (!rejectTarget) return;
    setProcessing(true);
    try {
      const res = await adminService.rejectLeave(rejectTarget._id, remarks);
      toast.success(res.message || 'Leave request rejected. No balance was deducted.');
      setRejectTarget(null);
      await refreshAll();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to reject leave request.'));
    } finally {
      setProcessing(false);
    }
  };

  const handleCancelApprovedConfirm = async () => {
    if (!cancelTarget) return;
    setProcessing(true);
    try {
      const res = await adminService.cancelApprovedLeave(cancelTarget._id, cancelReason.trim());
      toast.success(res.message || 'Leave cancelled and balance restored.');
      setCancelTarget(null);
      setCancelReason('');
      await refreshAll();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to cancel approved leave.'));
    } finally {
      setProcessing(false);
    }
  };

  const getTabCount = (st) => {
    if (st === 'All') return stats.totalRequests;
    if (st === 'Pending') return stats.pendingRequests;
    if (st === 'Approved') return stats.approvedRequests;
    if (st === 'Rejected') return stats.rejectedRequests;
    if (st === 'Cancelled') return stats.cancelledRequests;
    return 0;
  };

  const approveBalance = getRemainingForLeave(approveTarget);
  const insufficientBalance =
    approveTarget && approveBalance && approveTarget.numberOfDays > approveBalance.remaining;

  const renderActionButtons = (lv, compact = false) => (
    <div className={`flex items-center gap-1.5 ${compact ? 'flex-wrap justify-end' : 'justify-end'}`}>
      {lv.status === 'Pending' && (
        <>
          <button
            type="button"
            onClick={() => openApproveDialog(lv)}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1 transition-colors whitespace-nowrap"
            title="Approve this leave request"
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            Approve
          </button>
          <button
            type="button"
            onClick={() => openRejectModal(lv)}
            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-1 transition-colors whitespace-nowrap"
            title="Reject this leave request"
          >
            <XCircle className="h-3.5 w-3.5 shrink-0" />
            Reject
          </button>
        </>
      )}

      {lv.status === 'Approved' && (
        <button
          type="button"
          onClick={() => openCancelDialog(lv)}
          className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-offset-1 transition-colors whitespace-nowrap"
          title="Cancel approved leave and restore balance"
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" />
          Cancel
        </button>
      )}

      <button
        type="button"
        onClick={() => setSelectedLeave(lv)}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-slate-600 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50/40 transition-colors whitespace-nowrap"
        title="View complete leave details"
      >
        <Eye className="h-3.5 w-3.5 shrink-0" />
        View
      </button>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Live Status Tabs with Counts */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', ...LEAVE_STATUSES].map((st) => {
          const isActive = statusFilter === st;
          const count = getTabCount(st);
          return (
            <button
              key={st}
              type="button"
              onClick={() => handleStatusChange(st)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span>{st}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums leading-none ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : st === 'Pending' && count > 0
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters Toolbar */}
      <div className="card p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employee name, email, department, or reason..."
              className="input-field pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={employeeFilter}
              onChange={(e) => setEmployeeFilter(e.target.value)}
              className="input-field w-auto min-w-[175px]"
              aria-label="Filter by employee"
            >
              <option value="All">All Employees</option>
              {employees.map((emp) => (
                <option key={emp._id} value={emp._id}>
                  {emp.name} ({emp.employeeId})
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="input-field w-auto min-w-[160px]"
              aria-label="Filter by leave type"
            >
              <option value="All">All Leave Types</option>
              {LEAVE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Leave Requests List */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 sm:px-6 py-3.5 border-b border-slate-100">
          <p className="text-sm font-semibold text-slate-800">
            Leave Applications{' '}
            <span className="ml-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 tabular-nums">
              {leaves.length}
            </span>
          </p>
          {stats.pendingRequests > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
              <Clock className="h-3.5 w-3.5" />
              {stats.pendingRequests} pending request{stats.pendingRequests === 1 ? '' : 's'} awaiting review
            </span>
          )}
        </div>

        {loading ? (
          <LoadingSpinner label="Loading leave requests..." />
        ) : leaves.length === 0 ? (
          <EmptyState
            title="No matching leave requests"
            description="No leave requests match the selected filters."
          />
        ) : (
          <>
            {/* Mobile / Narrow Card View */}
            <div className="divide-y divide-slate-100 md:hidden">
              {leaves.map((lv) => (
                <div key={lv._id} className="p-4 space-y-3 bg-white">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 text-xs font-bold">
                        {getInitials(lv.employeeId?.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {lv.employeeId?.name || 'Unknown'}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {lv.employeeId?.department || '—'} • {lv.employeeId?.email}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={lv.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-lg p-3 border border-slate-100">
                    <div>
                      <p className="text-slate-500">Leave Type</p>
                      <p className="font-semibold text-slate-900 mt-0.5">{lv.leaveType}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Duration</p>
                      <p className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                        {lv.numberOfDays} {lv.numberOfDays === 1 ? 'day' : 'days'}
                      </p>
                    </div>
                    <div className="col-span-2 flex items-center gap-1.5 text-slate-700 pt-1">
                      <CalendarDays className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="tabular-nums font-medium">
                        {formatDate(lv.startDate)} – {formatDate(lv.endDate)}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2">{lv.reason}</p>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-slate-400">
                      Applied {formatDate(lv.appliedAt)}
                    </span>
                    {renderActionButtons(lv, true)}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop / Tablet Table View with Sticky Actions Column */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[920px] divide-y divide-slate-100">
                <thead>
                  <tr>
                    <th className="table-th">Employee</th>
                    <th className="table-th">Leave Type</th>
                    <th className="table-th">Dates</th>
                    <th className="table-th text-center">Days</th>
                    <th className="table-th">Reason</th>
                    <th className="table-th">Applied</th>
                    <th className="table-th">Status</th>
                    <th className="table-th text-right sticky right-0 z-10 bg-slate-50 shadow-[-6px_0_10px_-6px_rgba(15,23,42,0.12)]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {leaves.map((lv) => (
                    <tr key={lv._id} className="group hover:bg-slate-50/90 transition-colors">
                      <td className="px-4 py-3 text-sm align-middle">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 text-xs font-bold">
                            {getInitials(lv.employeeId?.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 whitespace-nowrap">
                              {lv.employeeId?.name || 'Unknown'}
                            </p>
                            <p className="text-xs text-slate-500 whitespace-nowrap">
                              {lv.employeeId?.department || '—'} • {lv.employeeId?.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-sm align-middle whitespace-nowrap font-medium text-slate-800">
                        {lv.leaveType}
                      </td>
                      <td className="px-3 py-3 text-xs align-middle whitespace-nowrap tabular-nums text-slate-700">
                        {formatDate(lv.startDate)} – {formatDate(lv.endDate)}
                      </td>
                      <td className="px-3 py-3 text-sm align-middle text-center tabular-nums font-bold text-slate-900">
                        {lv.numberOfDays}
                      </td>
                      <td className="px-3 py-3 text-sm align-middle max-w-[180px]">
                        <p className="truncate text-slate-600" title={lv.reason}>
                          {lv.reason}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-xs align-middle whitespace-nowrap text-slate-500">
                        {formatDate(lv.appliedAt)}
                      </td>
                      <td className="px-3 py-3 text-sm align-middle">
                        <StatusBadge status={lv.status} />
                      </td>
                      <td className="px-4 py-3 text-right align-middle whitespace-nowrap sticky right-0 z-10 bg-white group-hover:bg-slate-50 transition-colors shadow-[-6px_0_10px_-6px_rgba(15,23,42,0.12)]">
                        {renderActionButtons(lv)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* View Details Modal */}
      <LeaveDetailModal
        leave={selectedLeave}
        isOpen={Boolean(selectedLeave)}
        onClose={() => setSelectedLeave(null)}
        actions={
          selectedLeave?.status === 'Pending' ? (
            <>
              <button
                type="button"
                onClick={() => openRejectModal(selectedLeave)}
                className="btn-danger"
              >
                <XCircle className="h-4 w-4" />
                Reject
              </button>
              <button
                type="button"
                onClick={() => openApproveDialog(selectedLeave)}
                className="btn-success"
              >
                <CheckCircle2 className="h-4 w-4" />
                Approve
              </button>
            </>
          ) : selectedLeave?.status === 'Approved' ? (
            <button
              type="button"
              onClick={() => openCancelDialog(selectedLeave)}
              className="btn-secondary text-amber-700 border-amber-300 hover:bg-amber-50"
            >
              <RotateCcw className="h-4 w-4" />
              Cancel & Restore Balance
            </button>
          ) : null
        }
      />

      {/* Approve Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        onConfirm={handleApproveConfirm}
        title="Approve Leave Request"
        message={
          approveTarget
            ? `Approve ${approveTarget.numberOfDays} day(s) of ${approveTarget.leaveType} for ${approveTarget.employeeId?.name} (${formatDate(
                approveTarget.startDate
              )} – ${formatDate(approveTarget.endDate)})?`
            : ''
        }
        confirmLabel="Confirm Approval"
        variant="success"
        loading={processing}
      >
        {approveBalance && (
          <div
            className={`rounded-lg border p-3 text-xs space-y-1 ${
              insufficientBalance
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            <div className="flex items-center justify-between font-semibold">
              <span>Current {approveTarget.leaveType} Remaining</span>
              <span className="tabular-nums">{approveBalance.remaining} days</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Deduction upon approval</span>
              <span className="tabular-nums">−{approveTarget.numberOfDays} days</span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-current/15 font-bold">
              <span>Balance after approval</span>
              <span className="tabular-nums">
                {approveBalance.remaining - approveTarget.numberOfDays} days
              </span>
            </div>
            {insufficientBalance && (
              <p className="flex items-center gap-1 pt-1 font-semibold">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                Insufficient balance — approval will be rejected by the server.
              </p>
            )}
          </div>
        )}
        <div className="mt-3">
          <label htmlFor="approve-remarks" className="label-text">
            Admin Remarks (optional)
          </label>
          <input
            id="approve-remarks"
            type="text"
            value={approveRemarks}
            onChange={(e) => setApproveRemarks(e.target.value)}
            placeholder="e.g., Approved. Enjoy your time off!"
            className="input-field"
          />
        </div>
      </ConfirmDialog>

      {/* Reject Modal (requires remarks) */}
      <RejectLeaveModal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        leave={rejectTarget}
        onConfirm={handleRejectConfirm}
        loading={processing}
      />

      {/* Authorized Cancel Approved Leave Dialog */}
      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancelApprovedConfirm}
        title="Cancel Approved Leave"
        message={
          cancelTarget
            ? `Cancel this approved ${cancelTarget.leaveType} for ${cancelTarget.employeeId?.name}? ${cancelTarget.numberOfDays} day(s) will be automatically restored to their balance.`
            : ''
        }
        confirmLabel="Cancel & Restore Balance"
        variant="danger"
        loading={processing}
      >
        <div>
          <label htmlFor="admin-cancel-reason" className="label-text">
            Authorization Reason (optional)
          </label>
          <input
            id="admin-cancel-reason"
            type="text"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="e.g., Employee returned early by mutual agreement"
            className="input-field"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
};
