import { useEffect, useState } from 'react';
import { Modal } from './Modal';
import { XCircle } from 'lucide-react';

export const RejectLeaveModal = ({ isOpen, onClose, leave, onConfirm, loading = false }) => {
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setRemarks('');
      setError('');
    }
  }, [isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (remarks.trim().length < 3) {
      setError('Please enter rejection remarks (minimum 3 characters).');
      return;
    }
    onConfirm(remarks.trim());
  };

  if (!leave) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Reject Leave Request"
      subtitle={`${leave.employeeId?.name || 'Employee'} • ${leave.leaveType} (${leave.numberOfDays} day${
        leave.numberOfDays === 1 ? '' : 's'
      })`}
      size="sm"
      footer={
        <>
          <button type="button" onClick={onClose} disabled={loading} className="btn-secondary">
            Cancel
          </button>
          <button
            type="submit"
            form="reject-leave-form"
            disabled={loading}
            className="btn-danger"
          >
            <XCircle className="h-4 w-4" />
            {loading ? 'Rejecting...' : 'Confirm Rejection'}
          </button>
        </>
      }
    >
      <form id="reject-leave-form" onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-slate-600">
          Provide a clear reason for rejecting this request. The employee&apos;s leave balance will{' '}
          <span className="font-semibold text-slate-900">not</span> be deducted.
        </p>
        <div>
          <label htmlFor="rejection-remarks" className="label-text">
            Rejection Remarks <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="rejection-remarks"
            rows={4}
            value={remarks}
            onChange={(e) => {
              setRemarks(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g., Overlapping project deadline; please coordinate alternate dates."
            className="input-field resize-none"
            required
          />
          {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
        </div>
      </form>
    </Modal>
  );
};
