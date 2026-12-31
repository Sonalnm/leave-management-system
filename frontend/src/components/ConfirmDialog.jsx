import { Modal } from './Modal';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

export const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  children = null,
}) => {
  const isDanger = variant === 'danger';
  const isSuccess = variant === 'success';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <button type="button" onClick={onClose} disabled={loading} className="btn-secondary">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={
              isDanger ? 'btn-danger' : isSuccess ? 'btn-success' : 'btn-primary'
            }
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
            isDanger
              ? 'bg-rose-50 text-rose-600'
              : isSuccess
              ? 'bg-emerald-50 text-emerald-600'
              : 'bg-indigo-50 text-indigo-600'
          }`}
        >
          {isSuccess ? (
            <CheckCircle2 className="h-5 w-5" />
          ) : (
            <AlertTriangle className="h-5 w-5" />
          )}
        </div>
        <div className="flex-1 text-sm text-slate-600 leading-relaxed">
          <p>{message}</p>
          {children && <div className="mt-3">{children}</div>}
        </div>
      </div>
    </Modal>
  );
};
