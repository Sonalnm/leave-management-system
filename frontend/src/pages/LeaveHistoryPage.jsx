import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Eye, Ban, CalendarPlus, ArrowUpDown } from 'lucide-react';
import { leaveService } from '../services/leaveService';
import { useToast } from '../hooks/useToast';
import { useDebounce } from '../hooks/useDebounce';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';
import { LeaveDetailModal } from '../components/LeaveDetailModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LEAVE_STATUSES, LEAVE_TYPES } from '../utils/constants';
import { extractErrorMessage, formatDate } from '../utils/formatters';

export const LeaveHistoryPage = () => {
  const toast = useToast();
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [sortBy, setSortBy] = useState('appliedAt');
  const [sortOrder, setSortOrder] = useState('desc');

  const [selectedLeave, setSelectedLeave] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const res = await leaveService.getMyLeaves({
        search: debouncedSearch || undefined,
        status: statusFilter,
        leaveType: typeFilter,
        sortBy,
        sortOrder,
      });
      setLeaves(res.leaves || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to fetch leave history.'));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, statusFilter, typeFilter, sortBy, sortOrder]);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves]);

  const handleSortToggle = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await leaveService.cancelLeave(cancelTarget._id, cancelReason.trim());
      toast.success('Pending leave request cancelled successfully.');
      setCancelTarget(null);
      setCancelReason('');
      setSelectedLeave(null);
      loadLeaves();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to cancel leave request.'));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="card p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by reason, leave type, or remarks..."
              className="input-field pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field w-auto min-w-[140px]"
              aria-label="Filter by status"
            >
              <option value="All">All Statuses</option>
              {LEAVE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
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

            <select
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [f, o] = e.target.value.split(':');
                setSortBy(f);
                setSortOrder(o);
              }}
              className="input-field w-auto min-w-[175px]"
              aria-label="Sort leave history"
            >
              <option value="appliedAt:desc">Newest Applied</option>
              <option value="appliedAt:asc">Oldest Applied</option>
              <option value="startDate:desc">Start Date (Latest)</option>
              <option value="startDate:asc">Start Date (Earliest)</option>
              <option value="numberOfDays:desc">Duration (Longest)</option>
              <option value="numberOfDays:asc">Duration (Shortest)</option>
            </select>

            <Link to="/apply-leave" className="btn-primary whitespace-nowrap">
              <CalendarPlus className="h-4 w-4" />
              Apply Leave
            </Link>
          </div>
        </div>
      </div>

      {/* Table */}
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
          <LoadingSpinner label="Loading leave history..." />
        ) : leaves.length === 0 ? (
          <EmptyState
            title="No leave applications found"
            description="Try adjusting your filters or submit a new leave request."
            action={
              <Link to="/apply-leave" className="btn-primary text-xs">
                <CalendarPlus className="h-4 w-4" />
                Apply for Leave
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] divide-y divide-slate-100">
              <thead>
                <tr>
                  <th className="table-th">Leave Type</th>
                  <th className="table-th">
                    <button
                      type="button"
                      onClick={() => handleSortToggle('startDate')}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      Start Date <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="table-th">End Date</th>
                  <th className="table-th">
                    <button
                      type="button"
                      onClick={() => handleSortToggle('numberOfDays')}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      Days <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="table-th">Reason</th>
                  <th className="table-th">
                    <button
                      type="button"
                      onClick={() => handleSortToggle('appliedAt')}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      Applied On <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="table-th">Status</th>
                  <th className="table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {leaves.map((leave) => (
                  <tr key={leave._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="table-td font-semibold text-slate-900 whitespace-nowrap">
                      {leave.leaveType}
                    </td>
                    <td className="table-td tabular-nums whitespace-nowrap">
                      {formatDate(leave.startDate)}
                    </td>
                    <td className="table-td tabular-nums whitespace-nowrap">
                      {formatDate(leave.endDate)}
                    </td>
                    <td className="table-td font-semibold tabular-nums whitespace-nowrap">
                      {leave.numberOfDays}
                    </td>
                    <td className="table-td max-w-[240px]">
                      <p className="truncate text-slate-600" title={leave.reason}>
                        {leave.reason}
                      </p>
                    </td>
                    <td className="table-td text-slate-500 whitespace-nowrap">
                      {formatDate(leave.appliedAt)}
                    </td>
                    <td className="table-td">
                      <StatusBadge status={leave.status} />
                    </td>
                    <td className="table-td text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedLeave(leave)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600 transition-colors"
                          title="View details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {leave.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => {
                              setCancelReason('');
                              setCancelTarget(leave);
                            }}
                            className="rounded-lg px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1 transition-colors"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Cancel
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

      <LeaveDetailModal
        leave={selectedLeave}
        isOpen={Boolean(selectedLeave)}
        onClose={() => setSelectedLeave(null)}
        actions={
          selectedLeave?.status === 'Pending' && (
            <button
              type="button"
              onClick={() => {
                setCancelReason('');
                setCancelTarget(selectedLeave);
              }}
              className="btn-danger"
            >
              <Ban className="h-4 w-4" />
              Cancel Request
            </button>
          )
        }
      />

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        title="Cancel Leave Request"
        message={
          cancelTarget
            ? `Are you sure you want to cancel your pending ${cancelTarget.leaveType} (${formatDate(
                cancelTarget.startDate
              )} – ${formatDate(cancelTarget.endDate)})?`
            : ''
        }
        confirmLabel="Yes, Cancel Request"
        variant="danger"
        loading={cancelling}
      >
        <div>
          <label className="label-text">Reason (optional)</label>
          <input
            type="text"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="e.g., Change in travel plans"
            className="input-field"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
};
