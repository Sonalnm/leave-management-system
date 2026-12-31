export const LEAVE_TYPES = [
  'Casual Leave',
  'Sick Leave',
  'Earned Leave',
  'Personal Leave',
];

export const LEAVE_STATUSES = ['Pending', 'Approved', 'Rejected', 'Cancelled'];

export const DEPARTMENTS = [
  'Engineering',
  'Product',
  'Design',
  'Human Resources',
  'Marketing',
  'Finance',
  'Operations',
  'Sales',
];

export const LEAVE_TYPE_COLORS = {
  'Casual Leave': {
    bar: 'bg-indigo-600',
    soft: 'bg-indigo-50',
    text: 'text-indigo-700',
    ring: 'ring-indigo-200',
    hex: '#4F46E5',
  },
  'Sick Leave': {
    bar: 'bg-rose-500',
    soft: 'bg-rose-50',
    text: 'text-rose-700',
    ring: 'ring-rose-200',
    hex: '#F43F5E',
  },
  'Earned Leave': {
    bar: 'bg-emerald-600',
    soft: 'bg-emerald-50',
    text: 'text-emerald-700',
    ring: 'ring-emerald-200',
    hex: '#059669',
  },
  'Personal Leave': {
    bar: 'bg-amber-500',
    soft: 'bg-amber-50',
    text: 'text-amber-700',
    ring: 'ring-amber-200',
    hex: '#F59E0B',
  },
};

export const STATUS_STYLES = {
  Pending: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
  Approved: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200',
  Cancelled: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200',
};
