import { useEffect, useState } from 'react';
import { Modal } from './Modal';
import { DEPARTMENTS } from '../utils/constants';
import { getTodayInputDate } from '../utils/formatters';

const DEFAULT_FORM = {
  name: '',
  email: '',
  password: '',
  employeeId: '',
  department: 'Engineering',
  designation: '',
  phone: '',
  joiningDate: getTodayInputDate(),
  role: 'employee',
  casualAllocated: 12,
  sickAllocated: 10,
  earnedAllocated: 15,
  personalAllocated: 5,
};

export const EmployeeFormModal = ({
  isOpen,
  onClose,
  employee = null,
  onSubmit,
  loading = false,
}) => {
  const isEdit = Boolean(employee);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (employee) {
      setForm({
        name: employee.name || '',
        email: employee.email || '',
        password: '',
        employeeId: employee.employeeId || '',
        department: employee.department || 'Engineering',
        designation: employee.designation || '',
        phone: employee.phone || '',
        joiningDate: employee.joiningDate
          ? new Date(employee.joiningDate).toISOString().slice(0, 10)
          : getTodayInputDate(),
        role: employee.role || 'employee',
        casualAllocated: employee.leaveBalances?.casual?.allocated ?? 12,
        sickAllocated: employee.leaveBalances?.sick?.allocated ?? 10,
        earnedAllocated: employee.leaveBalances?.earned?.allocated ?? 15,
        personalAllocated: employee.leaveBalances?.personal?.allocated ?? 5,
      });
    } else {
      setForm(DEFAULT_FORM);
    }
  }, [isOpen, employee]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.employeeId.trim() || !form.designation.trim()) {
      setError('Please complete all required employee fields.');
      return;
    }
    if (!isEdit && form.password.length < 6) {
      setError('Initial password must be at least 6 characters.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      employeeId: form.employeeId.trim().toUpperCase(),
      department: form.department,
      designation: form.designation.trim(),
      phone: form.phone.trim(),
      joiningDate: form.joiningDate,
      role: form.role,
      leaveBalances: {
        casual: { allocated: Number(form.casualAllocated) || 0 },
        sick: { allocated: Number(form.sickAllocated) || 0 },
        earned: { allocated: Number(form.earnedAllocated) || 0 },
        personal: { allocated: Number(form.personalAllocated) || 0 },
      },
    };
    if (!isEdit) payload.password = form.password;

    onSubmit(payload);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Employee Details' : 'Add New Employee'}
      subtitle={
        isEdit
          ? `Updating profile & leave allocation for ${employee.name}`
          : 'Create an account and configure annual leave allocation.'
      }
      size="lg"
      footer={
        <>
          <button type="button" onClick={onClose} disabled={loading} className="btn-secondary">
            Cancel
          </button>
          <button
            type="submit"
            form="employee-form"
            disabled={loading}
            className="btn-primary"
          >
            {loading ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Employee'}
          </button>
        </>
      }
    >
      <form id="employee-form" onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label-text">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g., Arjun Mehta"
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="label-text">
              Email Address <span className="text-rose-500">*</span>
            </label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="name@company.com"
              className="input-field"
              required
            />
          </div>

          {!isEdit && (
            <div>
              <label className="label-text">
                Initial Password <span className="text-rose-500">*</span>
              </label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Min. 6 characters"
                className="input-field"
                required
              />
            </div>
          )}

          <div>
            <label className="label-text">
              Employee ID <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              name="employeeId"
              value={form.employeeId}
              onChange={handleChange}
              placeholder="EMP-1010"
              className="input-field uppercase"
              required
            />
          </div>

          <div>
            <label className="label-text">Department</label>
            <select
              name="department"
              value={form.department}
              onChange={handleChange}
              className="input-field"
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text">
              Designation <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              name="designation"
              value={form.designation}
              onChange={handleChange}
              placeholder="e.g., Software Engineer"
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="label-text">Phone Number</label>
            <input
              type="text"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="+91 98765 43210"
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">Joining Date</label>
            <input
              type="date"
              name="joiningDate"
              value={form.joiningDate}
              onChange={handleChange}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="label-text">Account Role</label>
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              className="input-field"
            >
              <option value="employee">Employee</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-3">
            Annual Leave Allocation (Days)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { name: 'casualAllocated', label: 'Casual', used: employee?.leaveBalances?.casual?.used },
              { name: 'sickAllocated', label: 'Sick', used: employee?.leaveBalances?.sick?.used },
              { name: 'earnedAllocated', label: 'Earned', used: employee?.leaveBalances?.earned?.used },
              { name: 'personalAllocated', label: 'Personal', used: employee?.leaveBalances?.personal?.used },
            ].map((item) => (
              <div key={item.name}>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {item.label}
                  {isEdit && (
                    <span className="text-slate-400"> (used: {item.used ?? 0})</span>
                  )}
                </label>
                <input
                  type="number"
                  min={isEdit ? item.used ?? 0 : 0}
                  max={365}
                  name={item.name}
                  value={form[item.name]}
                  onChange={handleChange}
                  className="input-field tabular-nums"
                />
              </div>
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
};
