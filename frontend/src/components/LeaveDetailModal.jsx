import { Modal } from './Modal';
import { StatusBadge } from './StatusBadge';
import { formatDate, formatDateTime, formatFileSize } from '../utils/formatters';
import { leaveService } from '../services/leaveService';
import { useToast } from '../hooks/useToast';
import { CalendarDays, FileText, Download, User, MessageSquare, Clock } from 'lucide-react';

export const LeaveDetailModal = ({ leave, isOpen, onClose, actions = null }) => {
  const toast = useToast();

  if (!leave) return null;

  const employee =
    leave.employeeId && typeof leave.employeeId === 'object' ? leave.employeeId : null;

  const handleDownload = async () => {
    try {
      await leaveService.downloadDocument(leave._id, leave.supportingDocument?.originalName);
    } catch {
      toast.error('Failed to download supporting document.');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Leave Application Details"
      subtitle={`Reference ID: ${leave._id?.slice(-8).toUpperCase()}`}
      size="lg"
      footer={
        <div className="flex items-center justify-between w-full gap-3">
          <button type="button" onClick={onClose} className="btn-secondary">
            Close
          </button>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/70">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Leave Type
            </p>
            <p className="mt-0.5 text-base font-bold text-slate-900">{leave.leaveType}</p>
          </div>
          <div className="text-right">
            <StatusBadge status={leave.status} />
            <p className="mt-1 text-xs font-medium text-slate-500 tabular-nums">
              {leave.numberOfDays} {leave.numberOfDays === 1 ? 'day' : 'days'} requested
            </p>
          </div>
        </div>

        {employee && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-slate-200/80">
            <div className="flex items-start gap-3">
              <User className="h-4 w-4 text-slate-400 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-slate-500">Employee</p>
                <p className="text-sm font-semibold text-slate-900">{employee.name}</p>
                <p className="text-xs text-slate-500">{employee.email}</p>
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Department & ID</p>
              <p className="text-sm font-semibold text-slate-900">{employee.department}</p>
              <p className="text-xs text-slate-500">
                {employee.employeeId} {employee.designation ? `• ${employee.designation}` : ''}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <CalendarDays className="h-3.5 w-3.5" />
              Start Date
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">{formatDate(leave.startDate)}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <CalendarDays className="h-3.5 w-3.5" />
              End Date
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">{formatDate(leave.endDate)}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              Applied On
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">{formatDate(leave.appliedAt)}</p>
          </div>
        </div>

        <div>
          <p className="label-text flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5" />
            Reason for Leave
          </p>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
            {leave.reason}
          </div>
        </div>

        {leave.supportingDocument?.originalName && (
          <div>
            <p className="label-text">Supporting Document</p>
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {leave.supportingDocument.originalName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatFileSize(leave.supportingDocument.size)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDownload}
                className="btn-secondary py-1.5 px-3 text-xs shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
            </div>
          </div>
        )}

        {(leave.adminRemarks || leave.reviewedAt) && (
          <div
            className={`p-4 rounded-xl border ${
              leave.status === 'Rejected'
                ? 'bg-rose-50/60 border-rose-200'
                : 'bg-emerald-50/60 border-emerald-200'
            }`}
          >
            <p className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 text-slate-700">
              <MessageSquare className="h-3.5 w-3.5" />
              Administrator Remarks
            </p>
            <p className="mt-1.5 text-sm text-slate-800">
              {leave.adminRemarks || 'No remarks provided.'}
            </p>
            {leave.reviewedAt && (
              <p className="mt-1.5 text-xs text-slate-500">
                Reviewed on {formatDateTime(leave.reviewedAt)}
                {leave.reviewedBy?.name ? ` by ${leave.reviewedBy.name}` : ''}
              </p>
            )}
          </div>
        )}

        {leave.status === 'Cancelled' && (
          <div className="p-4 rounded-xl border bg-slate-50 border-slate-200">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Cancellation Details
            </p>
            <p className="mt-1 text-sm text-slate-700">
              {leave.cancellationReason || 'Cancelled'}
            </p>
            {leave.cancelledAt && (
              <p className="mt-1 text-xs text-slate-500">
                Cancelled on {formatDateTime(leave.cancelledAt)}
                {leave.cancelledBy?.name ? ` by ${leave.cancelledBy.name}` : ''}
              </p>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
