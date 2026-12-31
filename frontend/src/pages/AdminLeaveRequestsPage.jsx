import { useCallback, useEffect, useState } from 'react';
import { Search, CheckCircle2, XCircle, Eye, RotateCcw } from 'lucide-react';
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

export const AdminLeaveRequestsPage = () => {
  const toast = useToast();
  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [employeeFilter, setEmployeeFilter] = useState('All');

  const [selectedLeave, setSelectedLeave] = useState(null);
  const [approveTarget, setApproveTarget] = useState(null);
  const [approveRemarks, setApproveRemarks] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [processing, setProcessing] = useState(false);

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
    adminService
      .getEmployees({ role: 'employee' })
      .then((res) => setEmployees(res.employees || []))
      .catch(() => {});
  }, []);

  const handleApproveConfirm = async () => {
    if (!approveTarget) return;
    setProcessing(true);
    try {
      const res = await adminService.approveLeave(approveTarget._id, approveRemarks.trim());
      toast.success(res.message || 'Leave approved successfully.');
      setApproveTarget(null);
      setApproveRemarks('');
      setSelectedLeave(null);
      loadLeaves();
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
      toast.success(res.message || 'Leave rejected.');
      setRejectTarget(null);
      setSelectedLeave(null);
      loadLeaves();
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
      setSelectedLeave(null);
      loadLeaves();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to cancel approved leave.'));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Quick Status Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', ...LEAVE_STATUSES].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
              statusFilter === st
                ? 'bg-navy-900 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {st}
          </button>
        ))}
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

      {/* Leave Requests Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-100">
          <p className="text-sm font-semibold text-slate-800">
            Leave Applications{' '}
            <span className="ml-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 tabular-nums">
              {leaves.length}
            </span>
          </p>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading leave requests..." />
        ) : leaves.length === 0 ? (
          <EmptyState
            title="No matching leave requests"
            description="No leave requests match the selected filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1060px] divide-y divide-slate-100">
              <thead>
                <tr>
                  <th className="table-th">Employee</th>
                  <th className="table-th">Department</th>
                  <th className="table-th">Leave Type</th>
                  <th className="table-th">Start Date</th>
                  <th className="table-th">End Date</th>
                  <th className="table-th">Days</th>
                  <th className="table-th">Reason</th>
                  <th className="table-th">Applied</th>
                  <th className="table-th">Status</th>
                  <th className="table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {leaves.map((lv) => (
                  <tr key={lv._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="table-td">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 text-xs font-bold">
                          {getInitials(lv.employeeId?.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 whitespace-nowrap">
                            {lv.employeeId?.name || 'Unknown'}
                          </p>
                          <p className="text-xs text-slate-500 whitespace-nowrap">
                            {lv.employeeId?.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="table-td whitespace-nowrap text-slate-600">
                      {lv.employeeId?.department || '—'}
                    </td>
                    <td className="table-td whitespace-nowrap font-medium text-slate-800">
                      {lv.leaveType}
                    </td>
                    <td className="table-td whitespace-nowrap tabular-nums">
                      {formatDate(lv.startDate)}
                    </td>
                    <td className="table-td whitespace-nowrap tabular-nums">
                      {formatDate(lv.endDate)}
                    </td>
                    <td className="table-td tabular-nums font-bold text-slate-900">
                      {lv.numberOfDays}
                    </td>
                    <td className="table-td max-w-[180px]">
                      <p className="truncate text-slate-600" title={lv.reason}>
                        {lv.reason}
                      </p>
                    </td>
                    <td className="table-td whitespace-nowrap text-xs text-slate-500">
                      {formatDate(lv.appliedAt)}
                    </td>
                    <td className="table-td">
                      <StatusBadge status={lv.status} />
                    </td>
                    <td className="table-td text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedLeave(lv)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {lv.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setApproveRemarks('');
                                setApproveTarget(lv);
                              }}
                              className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                              title="Approve Leave"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setRejectTarget(lv)}
                              className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                              title="Reject Leave"
                            >
                              <XCircle className="h-4 w-4" />
                            </button>
                          </>
                        )}
                        {lv.status === 'Approved' && (
                          <button
                            type="button"
                            onClick={() => {
                              setCancelReason('');
                              setCancelTarget(lv);
                            }}
                            className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50"
                            title="Cancel Approved Leave & Restore Balance"
                          >
                            <RotateCcw className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
                onClick={() => setRejectTarget(selectedLeave)}
                className="btn-danger"
              >
                <XCircle className="h-4 w-4" />
                Reject
              </button>
              <button
                type="button"
                onClick={() => {
                  setApproveRemarks('');
                  setApproveTarget(selectedLeave);
                }}
                className="btn-success"
              >
                <CheckCircle2 className="h-4 w-4" />
                Approve
              </button>
            </>
          ) : selectedLeave?.status === 'Approved' ? (
            <button
              type="button"
              onClick={() => {
                setCancelReason('');
                setCancelTarget(selectedLeave);
              }}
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
            ? `Approve ${approveTarget.numberOfDays} day(s) of ${approveTarget.leaveType} for ${approveTarget.employeeId?.name}? The balance will be verified and deducted atomically.`
            : ''
        }
        confirmLabel="Approve Leave"
        variant="success"
        loading={processing}
      >
        <div>
          <label className="label-text">Admin Remarks (optional)</label>
          <input
            type="text"
            value={approveRemarks}
            onChange={(e) => setApproveRemarks(e.target.value)}
            placeholder="e.g., Approved. Enjoy your time off!"
            className="input-field"
          />
        </div>
      </ConfirmDialog>

      {/* Reject Modal */}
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
          <label className="label-text">Authorization Reason (optional)</label>
          <input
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
