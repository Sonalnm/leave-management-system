import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarPlus,
  Upload,
  X,
  FileText,
  AlertCircle,
  CheckCircle2,
  Info,
  ArrowRight,
} from 'lucide-react';
import { employeeService } from '../services/employeeService';
import { leaveService } from '../services/leaveService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { LEAVE_TYPES, LEAVE_TYPE_COLORS } from '../utils/constants';
import {
  calculateInclusiveDays,
  extractErrorMessage,
  formatFileSize,
  getTodayInputDate,
} from '../utils/formatters';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const ApplyLeavePage = () => {
  const { refreshUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const today = getTodayInputDate();
  const [balanceSummary, setBalanceSummary] = useState(null);
  const [loadingBalances, setLoadingBalances] = useState(true);

  const [leaveType, setLeaveType] = useState('Casual Leave');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [file, setFile] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successLeave, setSuccessLeave] = useState(null);

  const fetchBalances = async () => {
    try {
      const res = await employeeService.getLeaveBalance();
      setBalanceSummary(res.balanceSummary);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not load leave balances.'));
    } finally {
      setLoadingBalances(false);
    }
  };

  useEffect(() => {
    fetchBalances();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedBalance = useMemo(() => {
    return (
      balanceSummary?.breakdown?.find((b) => b.leaveType === leaveType) || {
        allocated: 0,
        used: 0,
        remaining: 0,
        pending: 0,
        availableAfterPending: 0,
      }
    );
  }, [balanceSummary, leaveType]);

  const numberOfDays = useMemo(() => {
    return calculateInclusiveDays(startDate, endDate);
  }, [startDate, endDate]);

  const handleFileChange = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (picked.size > 5 * 1024 * 1024) {
      setError('Supporting document must be smaller than 5 MB.');
      e.target.value = '';
      return;
    }
    setFile(picked);
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessLeave(null);

    if (!leaveType || !startDate || !endDate || !reason.trim()) {
      setError('Please complete all required fields.');
      return;
    }
    if (startDate < today) {
      setError('Past dates are not allowed for new leave applications.');
      return;
    }
    if (endDate < startDate) {
      setError('End date cannot be earlier than start date.');
      return;
    }
    if (numberOfDays > selectedBalance.availableAfterPending) {
      setError(
        `Insufficient ${leaveType} balance. Requested ${numberOfDays} day(s), but only ${selectedBalance.availableAfterPending} day(s) are available (remaining: ${selectedBalance.remaining}, pending: ${selectedBalance.pending}).`
      );
      return;
    }
    if (reason.trim().length < 5) {
      setError('Please enter a reason of at least 5 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('leaveType', leaveType);
      formData.append('startDate', startDate);
      formData.append('endDate', endDate);
      formData.append('reason', reason.trim());
      if (file) {
        formData.append('supportingDocument', file);
      }

      const res = await leaveService.applyLeave(formData);
      setSuccessLeave(res.leave);
      setBalanceSummary(res.balanceSummary);
      setStartDate('');
      setEndDate('');
      setReason('');
      setFile(null);
      refreshUser();
      toast.success('Leave application submitted and awaiting approval!');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to submit leave request.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingBalances) return <LoadingSpinner label="Loading leave balance..." />;

  const exceedsAvailable =
    numberOfDays > 0 && numberOfDays > selectedBalance.availableAfterPending;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Main Form */}
      <div className="lg:col-span-2 space-y-5">
        {successLeave && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 flex items-start gap-3.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="text-sm font-bold text-emerald-900">
                Leave application submitted successfully!
              </h3>
              <p className="mt-1 text-sm text-emerald-800">
                Your <strong>{successLeave.leaveType}</strong> request for{' '}
                <strong>{successLeave.numberOfDays}</strong> day(s) is now marked as{' '}
                <strong className="uppercase">Pending</strong>. Leave balance will be deducted only
                after administrator approval.
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                <Link
                  to="/leave-history"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  View Leave History
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  Back to Dashboard
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="card p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-slate-900">New Leave Request</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              All fields marked with * are mandatory. Overlapping or past dates are prevented.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="leaveType" className="label-text">
                Leave Type <span className="text-rose-500">*</span>
              </label>
              <select
                id="leaveType"
                value={leaveType}
                onChange={(e) => {
                  setLeaveType(e.target.value);
                  if (error) setError('');
                }}
                className="input-field"
                required
              >
                {LEAVE_TYPES.map((type) => {
                  const b = balanceSummary?.breakdown?.find((x) => x.leaveType === type);
                  return (
                    <option key={type} value={type}>
                      {type} ({b?.availableAfterPending ?? 0} day(s) available)
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="startDate" className="label-text">
                  Start Date <span className="text-rose-500">*</span>
                </label>
                <input
                  id="startDate"
                  type="date"
                  min={today}
                  value={startDate}
                  onChange={(e) => {
                    const nextStart = e.target.value;
                    setStartDate(nextStart);
                    if (endDate && nextStart && endDate < nextStart) {
                      setEndDate(nextStart);
                    }
                    if (error) setError('');
                  }}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label htmlFor="endDate" className="label-text">
                  End Date <span className="text-rose-500">*</span>
                </label>
                <input
                  id="endDate"
                  type="date"
                  min={startDate || today}
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    if (error) setError('');
                  }}
                  className="input-field"
                  required
                />
              </div>
            </div>

            {/* Auto-calculated Duration Pill */}
            <div
              className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 ${
                exceedsAvailable
                  ? 'border-rose-200 bg-rose-50'
                  : 'border-indigo-100 bg-indigo-50/70'
              }`}
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Calculated Duration
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Includes both start and end dates (calendar days)
                </p>
              </div>
              <div className="text-right">
                <p
                  className={`text-2xl font-extrabold tabular-nums ${
                    exceedsAvailable ? 'text-rose-700' : 'text-brand-700'
                  }`}
                >
                  {numberOfDays} {numberOfDays === 1 ? 'Day' : 'Days'}
                </p>
                {exceedsAvailable && (
                  <p className="text-xs font-semibold text-rose-600">Exceeds available balance</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="reason" className="label-text">
                Reason for Leave <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="reason"
                rows={4}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Briefly describe the reason for your leave request..."
                className="input-field resize-none"
                maxLength={1000}
                required
              />
              <div className="mt-1 flex justify-between text-xs text-slate-400">
                <span>Minimum 5 characters</span>
                <span className="tabular-nums">{reason.length}/1000</span>
              </div>
            </div>

            {/* Supporting Document Upload */}
            <div>
              <label className="label-text">Supporting Document (Optional)</label>
              {!file ? (
                <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 px-6 py-6 text-center cursor-pointer hover:border-brand-400 hover:bg-brand-50/30 transition-colors">
                  <Upload className="h-6 w-6 text-slate-400 mb-2" />
                  <p className="text-sm font-medium text-slate-700">
                    Click to attach a file <span className="text-slate-400">(optional)</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    PDF, PNG, JPG, DOC, or DOCX up to 5 MB
                  </p>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50/40 px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{file.name}</p>
                      <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-rose-600 transition-colors"
                    aria-label="Remove attachment"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || exceedsAvailable}
                className="btn-primary px-6"
              >
                <CalendarPlus className="h-4 w-4" />
                {submitting ? 'Submitting...' : 'Submit Leave Application'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Sidebar Balance Summary */}
      <div className="space-y-5">
        <div className="card p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Your Leave Balances</h3>
          <div className="space-y-3">
            {balanceSummary?.breakdown?.map((item) => {
              const isSelected = item.leaveType === leaveType;
              const colors = LEAVE_TYPE_COLORS[item.leaveType] || LEAVE_TYPE_COLORS['Casual Leave'];
              return (
                <button
                  type="button"
                  key={item.key}
                  onClick={() => setLeaveType(item.leaveType)}
                  className={`w-full text-left rounded-xl border p-3.5 transition-all ${
                    isSelected
                      ? 'border-brand-400 bg-brand-50/40 ring-1 ring-brand-200'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">{item.label}</span>
                    <span className={`text-xs font-bold tabular-nums ${colors.text}`}>
                      {item.remaining} left
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${colors.bar}`}
                      style={{
                        width: `${
                          item.allocated > 0
                            ? Math.min(100, Math.round((item.used / item.allocated) * 100))
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                    <span>
                      Allocated: {item.allocated} • Used: {item.used}
                    </span>
                    {item.pending > 0 && (
                      <span className="text-amber-600 font-semibold">{item.pending} pending</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="card p-5 bg-slate-50/80">
          <div className="flex items-start gap-2.5">
            <Info className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
              <p className="font-semibold text-slate-800">Policy Reminders</p>
              <p>• New applications automatically start with a Pending status.</p>
              <p>• Balance is deducted only after administrator approval.</p>
              <p>• Overlapping or duplicate date ranges are blocked automatically.</p>
              <p>• Pending requests can be cancelled anytime from Leave History.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
