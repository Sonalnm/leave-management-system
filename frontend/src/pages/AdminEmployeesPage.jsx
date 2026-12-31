import { useCallback, useEffect, useState } from 'react';
import {
  Search,
  UserPlus,
  Edit3,
  Eye,
  Power,
  Mail,
  Building2,
  Calendar,
  Phone,
} from 'lucide-react';
import { adminService } from '../services/adminService';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useDebounce } from '../hooks/useDebounce';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';
import { EmployeeFormModal } from '../components/EmployeeFormModal';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DEPARTMENTS, LEAVE_TYPE_COLORS } from '../utils/constants';
import { extractErrorMessage, formatDate, getInitials } from '../utils/formatters';

export const AdminEmployeesPage = () => {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState(DEPARTMENTS);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [saving, setSaving] = useState(false);

  const [viewEmployee, setViewEmployee] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [togglingStatus, setTogglingStatus] = useState(false);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getEmployees({
        search: debouncedSearch || undefined,
        department: departmentFilter,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      });
      setEmployees(res.employees || []);
      if (res.departments?.length) {
        setDepartments(Array.from(new Set([...res.departments, ...DEPARTMENTS])).sort());
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load employees.'));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, departmentFilter, statusFilter]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const handleSaveEmployee = async (payload) => {
    setSaving(true);
    try {
      if (editingEmployee) {
        await adminService.updateEmployee(editingEmployee._id, payload);
        toast.success('Employee details updated successfully.');
      } else {
        await adminService.createEmployee(payload);
        toast.success('New employee account created successfully.');
      }
      setFormOpen(false);
      setEditingEmployee(null);
      loadEmployees();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save employee.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatusConfirm = async () => {
    if (!statusTarget) return;
    setTogglingStatus(true);
    try {
      const nextActive = !statusTarget.isActive;
      const res = await adminService.toggleEmployeeStatus(statusTarget._id, nextActive);
      toast.success(res.message);
      setStatusTarget(null);
      loadEmployees();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update account status.'));
    } finally {
      setTogglingStatus(false);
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
              placeholder="Search by name, email, employee ID, or designation..."
              className="input-field pl-10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="input-field w-auto min-w-[165px]"
              aria-label="Filter by department"
            >
              <option value="All">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field w-auto min-w-[130px]"
              aria-label="Filter by account status"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setEditingEmployee(null);
                setFormOpen(true);
              }}
              className="btn-primary whitespace-nowrap"
            >
              <UserPlus className="h-4 w-4" />
              Add Employee
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-100">
          <p className="text-sm font-semibold text-slate-800">
            Team Directory{' '}
            <span className="ml-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 tabular-nums">
              {employees.length}
            </span>
          </p>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading employees..." />
        ) : employees.length === 0 ? (
          <EmptyState
            title="No employees found"
            description="No team members match your search criteria."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] divide-y divide-slate-100">
              <thead>
                <tr>
                  <th className="table-th">Employee</th>
                  <th className="table-th">Employee ID</th>
                  <th className="table-th">Department</th>
                  <th className="table-th">Role</th>
                  <th className="table-th">Leave Balance</th>
                  <th className="table-th">Joined</th>
                  <th className="table-th">Status</th>
                  <th className="table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {employees.map((emp) => {
                  const totals = emp.balanceSummary?.totals || {
                    allocated: 0,
                    used: 0,
                    remaining: 0,
                  };
                  const isSelf = emp._id === currentUser?._id;

                  return (
                    <tr key={emp._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="table-td">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                            {getInitials(emp.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 whitespace-nowrap">
                              {emp.name}
                            </p>
                            <p className="text-xs text-slate-500 whitespace-nowrap">{emp.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="table-td font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                        {emp.employeeId}
                      </td>
                      <td className="table-td whitespace-nowrap">
                        <p className="font-medium text-slate-800">{emp.department}</p>
                        <p className="text-xs text-slate-500">{emp.designation}</p>
                      </td>
                      <td className="table-td whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                            emp.role === 'admin'
                              ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {emp.role}
                        </span>
                      </td>
                      <td className="table-td whitespace-nowrap tabular-nums">
                        <span className="font-bold text-slate-900">{totals.remaining}</span>
                        <span className="text-xs text-slate-500"> / {totals.allocated} left</span>
                      </td>
                      <td className="table-td whitespace-nowrap text-xs text-slate-500">
                        {formatDate(emp.joiningDate)}
                      </td>
                      <td className="table-td">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            emp.isActive
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                              : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              emp.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {emp.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="table-td text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewEmployee(emp)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                            title="View Details & Balances"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEmployee(emp);
                              setFormOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                            title="Edit Employee"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => setStatusTarget(emp)}
                              className={`rounded-lg p-1.5 transition-colors ${
                                emp.isActive
                                  ? 'text-rose-500 hover:bg-rose-50'
                                  : 'text-emerald-600 hover:bg-emerald-50'
                              }`}
                              title={emp.isActive ? 'Deactivate Account' : 'Activate Account'}
                            >
                              <Power className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <EmployeeFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingEmployee(null);
        }}
        employee={editingEmployee}
        onSubmit={handleSaveEmployee}
        loading={saving}
      />

      {/* Employee Details & Balances Modal */}
      <Modal
        isOpen={Boolean(viewEmployee)}
        onClose={() => setViewEmployee(null)}
        title="Employee Profile & Leave Balances"
        subtitle={viewEmployee ? `${viewEmployee.employeeId} • ${viewEmployee.role}` : ''}
        size="md"
        footer={
          <div className="flex items-center justify-between w-full">
            <button type="button" onClick={() => setViewEmployee(null)} className="btn-secondary">
              Close
            </button>
            {viewEmployee && (
              <button
                type="button"
                onClick={() => {
                  const emp = viewEmployee;
                  setViewEmployee(null);
                  setEditingEmployee(emp);
                  setFormOpen(true);
                }}
                className="btn-primary"
              >
                <Edit3 className="h-4 w-4" />
                Edit Details
              </button>
            )}
          </div>
        }
      >
        {viewEmployee && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white text-lg font-bold">
                {getInitials(viewEmployee.name)}
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">{viewEmployee.name}</h3>
                <p className="text-sm text-slate-500">{viewEmployee.designation}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-slate-50 p-4 rounded-xl border border-slate-200/70">
              <div className="flex items-center gap-2 text-slate-700">
                <Mail className="h-4 w-4 text-slate-400" />
                <span className="truncate">{viewEmployee.email}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <Building2 className="h-4 w-4 text-slate-400" />
                <span>{viewEmployee.department}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <Calendar className="h-4 w-4 text-slate-400" />
                <span>Joined {formatDate(viewEmployee.joiningDate)}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <Phone className="h-4 w-4 text-slate-400" />
                <span>{viewEmployee.phone || 'Not provided'}</span>
              </div>
            </div>

            <div>
              <h4 className="label-text mb-3">Individual Leave Balance Summary</h4>
              <div className="grid grid-cols-2 gap-3">
                {viewEmployee.balanceSummary?.breakdown?.map((b) => {
                  const color = LEAVE_TYPE_COLORS[b.leaveType] || LEAVE_TYPE_COLORS['Casual Leave'];
                  return (
                    <div key={b.key} className="rounded-xl border border-slate-200 p-3.5">
                      <p className={`text-xs font-semibold ${color.text}`}>{b.label}</p>
                      <p className="mt-1 text-xl font-extrabold text-slate-900 tabular-nums">
                        {b.remaining}
                        <span className="text-xs font-medium text-slate-400 ml-1">
                          / {b.allocated} left
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        Used: {b.used} • Pending: {b.pending}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Activate / Deactivate Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleToggleStatusConfirm}
        title={statusTarget?.isActive ? 'Deactivate Account' : 'Activate Account'}
        message={
          statusTarget?.isActive
            ? `Are you sure you want to deactivate ${statusTarget?.name}'s account? They will immediately lose access to the portal.`
            : `Reactivate ${statusTarget?.name}'s account and restore their login access?`
        }
        confirmLabel={statusTarget?.isActive ? 'Deactivate' : 'Activate'}
        variant={statusTarget?.isActive ? 'danger' : 'success'}
        loading={togglingStatus}
      />
    </div>
  );
};
