const User = require('../models/User');
const Leave = require('../models/Leave');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getTodayUTC } = require('../utils/dateUtils');
const {
  computeBalanceSummary,
  getPendingDaysByType,
  atomicDeductBalance,
  atomicRestoreBalance,
} = require('../services/balanceService');
const { escapeRegex } = require('../services/leaveService');

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * @desc    Get admin dashboard analytics, charts, and recent activity
 * @route   GET /api/admin/dashboard
 * @access  Private/Admin
 */
const getDashboard = asyncHandler(async (req, res) => {
  const today = getTodayUTC();

  const [
    totalEmployees,
    activeEmployees,
    statusBreakdown,
    onLeaveTodayCount,
    recentLeaves,
    employeesOverview,
    monthlyRaw,
    typeBreakdownRaw,
  ] = await Promise.all([
    User.countDocuments({ role: 'employee' }),
    User.countDocuments({ role: 'employee', isActive: true }),
    Leave.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Leave.distinct('employeeId', {
      status: 'Approved',
      startDate: { $lte: today },
      endDate: { $gte: today },
    }).then((ids) => ids.length),
    Leave.find()
      .sort({ appliedAt: -1 })
      .limit(8)
      .populate('employeeId', 'name email employeeId department designation')
      .populate('reviewedBy', 'name')
      .lean(),
    User.find({ role: 'employee' })
      .select('name email employeeId department designation isActive leaveBalances')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Leave.aggregate([
      {
        $match: {
          appliedAt: {
            $gte: new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 5, 1)),
          },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$appliedAt' },
            month: { $month: '$appliedAt' },
          },
          total: { $sum: 1 },
          approved: { $sum: { $cond: [{ $eq: ['$status', 'Approved'] }, 1, 0] } },
          pending: { $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] } },
          rejected: { $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] } },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Leave.aggregate([
      {
        $group: {
          _id: '$leaveType',
          count: { $sum: 1 },
          totalDays: { $sum: '$numberOfDays' },
        },
      },
      { $sort: { count: -1 } },
    ]),
  ]);

  const counts = { Pending: 0, Approved: 0, Rejected: 0, Cancelled: 0 };
  statusBreakdown.forEach((row) => {
    counts[row._id] = row.count;
  });
  const totalRequests =
    counts.Pending + counts.Approved + counts.Rejected + counts.Cancelled;

  // Build continuous 6-month series for BarChart
  const monthlyMap = new Map();
  monthlyRaw.forEach((row) => {
    const key = `${row._id.year}-${row._id.month}`;
    monthlyMap.set(key, row);
  });

  const monthlyApplications = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - offset, 1));
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const found = monthlyMap.get(`${y}-${m}`);
    monthlyApplications.push({
      month: `${MONTH_NAMES[m - 1]} ${String(y).slice(-2)}`,
      total: found ? found.total : 0,
      approved: found ? found.approved : 0,
      pending: found ? found.pending : 0,
      rejected: found ? found.rejected : 0,
    });
  }

  const statusDistribution = [
    { name: 'Pending', value: counts.Pending, color: '#F59E0B' },
    { name: 'Approved', value: counts.Approved, color: '#10B981' },
    { name: 'Rejected', value: counts.Rejected, color: '#EF4444' },
    { name: 'Cancelled', value: counts.Cancelled, color: '#64748B' },
  ];

  const employeesWithSummary = employeesOverview.map((emp) => ({
    ...emp,
    balanceSummary: computeBalanceSummary(emp),
  }));

  res.status(200).json({
    success: true,
    stats: {
      totalEmployees,
      activeEmployees,
      totalRequests,
      pendingRequests: counts.Pending,
      approvedRequests: counts.Approved,
      rejectedRequests: counts.Rejected,
      cancelledRequests: counts.Cancelled,
      employeesOnLeave: onLeaveTodayCount,
    },
    charts: {
      monthlyApplications,
      statusDistribution,
      leaveTypeDistribution: typeBreakdownRaw.map((row) => ({
        leaveType: row._id,
        count: row.count,
        totalDays: row.totalDays,
      })),
    },
    recentLeaves,
    employeesOverview: employeesWithSummary,
  });
});

/**
 * @desc    List all employees with optional search & department filters
 * @route   GET /api/admin/employees
 * @access  Private/Admin
 */
const getEmployees = asyncHandler(async (req, res) => {
  const { search, department, status, role } = req.query;

  const filter = {};
  if (role && ['employee', 'admin'].includes(role)) {
    filter.role = role;
  }
  if (department && department !== 'All') {
    filter.department = String(department).trim();
  }
  if (status === 'active') {
    filter.isActive = true;
  } else if (status === 'inactive') {
    filter.isActive = false;
  }
  if (search && String(search).trim()) {
    const safeRegex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [
      { name: safeRegex },
      { email: safeRegex },
      { employeeId: safeRegex },
      { department: safeRegex },
      { designation: safeRegex },
    ];
  }

  const [employees, departments] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).lean(),
    User.distinct('department'),
  ]);

  const enriched = await Promise.all(
    employees.map(async (emp) => {
      const pendingByType = await getPendingDaysByType(emp._id);
      return {
        ...emp,
        id: emp._id,
        balanceSummary: computeBalanceSummary(emp, pendingByType),
      };
    })
  );

  res.status(200).json({
    success: true,
    count: enriched.length,
    departments: departments.sort(),
    employees: enriched,
  });
});

/**
 * @desc    Get single employee details with leave history
 * @route   GET /api/admin/employees/:id
 * @access  Private/Admin
 */
const getEmployeeById = asyncHandler(async (req, res) => {
  const employee = await User.findById(req.params.id).lean();
  if (!employee) {
    throw new ApiError(404, 'Employee not found.');
  }

  const [pendingByType, leaves] = await Promise.all([
    getPendingDaysByType(employee._id),
    Leave.find({ employeeId: employee._id }).sort({ appliedAt: -1 }).limit(20).lean(),
  ]);

  res.status(200).json({
    success: true,
    employee: {
      ...employee,
      id: employee._id,
      balanceSummary: computeBalanceSummary(employee, pendingByType),
    },
    leaves,
  });
});

/**
 * @desc    Create a new employee (or admin) account
 * @route   POST /api/admin/employees
 * @access  Private/Admin
 */
const createEmployee = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    employeeId,
    department,
    designation,
    phone,
    joiningDate,
    role = 'employee',
    leaveBalances,
  } = req.body;

  const normalizedEmail = String(email).trim().toLowerCase();
  const normalizedEmpId = String(employeeId).trim().toUpperCase();

  const existing = await User.findOne({
    $or: [{ email: normalizedEmail }, { employeeId: normalizedEmpId }],
  });

  if (existing) {
    if (existing.email === normalizedEmail) {
      throw new ApiError(409, 'An employee with this email address already exists.');
    }
    throw new ApiError(409, `Employee ID "${normalizedEmpId}" is already in use.`);
  }

  const defaults = User.DEFAULT_ALLOCATIONS;
  const resolvedBalances = {
    casual: {
      allocated: Number(leaveBalances?.casual?.allocated ?? defaults.casual),
      used: 0,
    },
    sick: {
      allocated: Number(leaveBalances?.sick?.allocated ?? defaults.sick),
      used: 0,
    },
    earned: {
      allocated: Number(leaveBalances?.earned?.allocated ?? defaults.earned),
      used: 0,
    },
    personal: {
      allocated: Number(leaveBalances?.personal?.allocated ?? defaults.personal),
      used: 0,
    },
  };

  for (const key of Object.keys(resolvedBalances)) {
    if (Number.isNaN(resolvedBalances[key].allocated) || resolvedBalances[key].allocated < 0) {
      throw new ApiError(400, `Leave allocation for ${key} must be a non-negative number.`);
    }
  }

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password,
    employeeId: normalizedEmpId,
    department: String(department).trim(),
    designation: String(designation).trim(),
    phone: phone ? String(phone).trim() : '',
    joiningDate: joiningDate ? new Date(joiningDate) : new Date(),
    role: role === 'admin' ? 'admin' : 'employee',
    isActive: true,
    leaveBalances: resolvedBalances,
  });

  res.status(201).json({
    success: true,
    message: 'Employee created successfully.',
    employee: {
      ...user.toJSON(),
      balanceSummary: computeBalanceSummary(user),
    },
  });
});

/**
 * @desc    Update employee details and configurable leave allocations
 * @route   PUT /api/admin/employees/:id
 * @access  Private/Admin
 */
const updateEmployee = asyncHandler(async (req, res) => {
  const employee = await User.findById(req.params.id);
  if (!employee) {
    throw new ApiError(404, 'Employee not found.');
  }

  const { name, email, employeeId, department, designation, phone, joiningDate, role, leaveBalances } =
    req.body;

  if (email && email.trim().toLowerCase() !== employee.email) {
    const emailTaken = await User.exists({
      email: email.trim().toLowerCase(),
      _id: { $ne: employee._id },
    });
    if (emailTaken) {
      throw new ApiError(409, 'Email address is already in use by another employee.');
    }
    employee.email = email.trim().toLowerCase();
  }

  if (employeeId && employeeId.trim().toUpperCase() !== employee.employeeId) {
    const idTaken = await User.exists({
      employeeId: employeeId.trim().toUpperCase(),
      _id: { $ne: employee._id },
    });
    if (idTaken) {
      throw new ApiError(409, 'Employee ID is already in use by another employee.');
    }
    employee.employeeId = employeeId.trim().toUpperCase();
  }

  if (typeof name === 'string' && name.trim()) employee.name = name.trim();
  if (typeof department === 'string' && department.trim()) employee.department = department.trim();
  if (typeof designation === 'string' && designation.trim()) employee.designation = designation.trim();
  if (typeof phone === 'string') employee.phone = phone.trim();
  if (joiningDate) employee.joiningDate = new Date(joiningDate);
  if (role && ['employee', 'admin'].includes(role)) {
    // Prevent admin from accidentally demoting themselves
    if (employee._id.toString() === req.user._id.toString() && role !== 'admin') {
      throw new ApiError(400, 'You cannot remove admin privileges from your own account.');
    }
    employee.role = role;
  }

  if (leaveBalances && typeof leaveBalances === 'object') {
    for (const key of ['casual', 'sick', 'earned', 'personal']) {
      if (leaveBalances[key] && leaveBalances[key].allocated !== undefined) {
        const allocatedVal = Number(leaveBalances[key].allocated);
        if (Number.isNaN(allocatedVal) || allocatedVal < 0) {
          throw new ApiError(400, `Invalid allocation value for ${key} leave.`);
        }
        const currentUsed = employee.leaveBalances[key]?.used || 0;
        if (allocatedVal < currentUsed) {
          throw new ApiError(
            400,
            `Cannot reduce ${key} leave allocation below ${currentUsed} day(s) already used.`
          );
        }
        employee.leaveBalances[key].allocated = allocatedVal;
      }
    }
  }

  await employee.save();

  const pendingByType = await getPendingDaysByType(employee._id);
  res.status(200).json({
    success: true,
    message: 'Employee details updated successfully.',
    employee: {
      ...employee.toJSON(),
      balanceSummary: computeBalanceSummary(employee, pendingByType),
    },
  });
});

/**
 * @desc    Activate or deactivate an employee account
 * @route   PATCH /api/admin/employees/:id/status
 * @access  Private/Admin
 */
const toggleEmployeeStatus = asyncHandler(async (req, res) => {
  const employee = await User.findById(req.params.id);
  if (!employee) {
    throw new ApiError(404, 'Employee not found.');
  }

  if (employee._id.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot deactivate your own admin account.');
  }

  const nextStatus =
    typeof req.body.isActive === 'boolean' ? req.body.isActive : !employee.isActive;
  employee.isActive = nextStatus;
  await employee.save();

  res.status(200).json({
    success: true,
    message: `Employee account ${nextStatus ? 'activated' : 'deactivated'} successfully.`,
    employee: employee.toJSON(),
  });
});

/**
 * @desc    View all leave requests with filtering
 * @route   GET /api/admin/leaves
 * @access  Private/Admin
 */
const getAllLeaves = asyncHandler(async (req, res) => {
  const { status, leaveType, employeeId, department, search } = req.query;

  const filter = {};
  if (status && status !== 'All' && Leave.LEAVE_STATUSES.includes(status)) {
    filter.status = status;
  }
  if (leaveType && leaveType !== 'All' && Leave.LEAVE_TYPES.includes(leaveType)) {
    filter.leaveType = leaveType;
  }

  // Resolve employee filters (specific employeeId, department, or text search)
  const userFilter = {};
  if (employeeId && employeeId !== 'All') {
    if (employeeId.match(/^[0-9a-fA-F]{24}$/)) {
      filter.employeeId = employeeId;
    }
  }
  if (department && department !== 'All') {
    userFilter.department = String(department).trim();
  }
  if (search && String(search).trim()) {
    const safeRegex = new RegExp(escapeRegex(String(search).trim()), 'i');
    userFilter.$or = [
      { name: safeRegex },
      { email: safeRegex },
      { employeeId: safeRegex },
      { department: safeRegex },
    ];
  }

  if (Object.keys(userFilter).length > 0 && !filter.employeeId) {
    const matchedUsers = await User.find(userFilter).select('_id').lean();
    const matchedIds = matchedUsers.map((u) => u._id);

    if (search && String(search).trim()) {
      const safeRegex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ employeeId: { $in: matchedIds } }, { reason: safeRegex }];
    } else {
      filter.employeeId = { $in: matchedIds };
    }
  }

  const leaves = await Leave.find(filter)
    .sort({ appliedAt: -1 })
    .populate('employeeId', 'name email employeeId department designation leaveBalances isActive')
    .populate('reviewedBy', 'name email employeeId')
    .populate('cancelledBy', 'name email employeeId')
    .lean();

  res.status(200).json({
    success: true,
    count: leaves.length,
    leaves,
  });
});

/**
 * @desc    Approve a pending leave request (atomic balance check & deduction)
 * @route   PATCH /api/admin/leaves/:id/approve
 * @access  Private/Admin
 */
const approveLeave = asyncHandler(async (req, res) => {
  const leave = await Leave.findById(req.params.id);
  if (!leave) {
    throw new ApiError(404, 'Leave request not found.');
  }

  if (leave.status === 'Approved') {
    throw new ApiError(409, 'This leave request has already been approved.');
  }
  if (leave.status !== 'Pending') {
    throw new ApiError(400, `Only pending leave requests can be approved. Current status: ${leave.status}.`);
  }

  // Atomically claim the leave transition from Pending -> Approved to prevent duplicate approval
  const remarks = typeof req.body?.adminRemarks === 'string' ? req.body.adminRemarks.trim() : '';
  const claimedLeave = await Leave.findOneAndUpdate(
    { _id: leave._id, status: 'Pending' },
    {
      $set: {
        status: 'Approved',
        adminRemarks: remarks || 'Approved',
        reviewedAt: new Date(),
        reviewedBy: req.user._id,
      },
    },
    { new: true }
  );

  if (!claimedLeave) {
    throw new ApiError(409, 'This leave request has already been processed.');
  }

  // Atomically deduct balance if sufficient remaining days exist
  const updatedEmployee = await atomicDeductBalance(
    claimedLeave.employeeId,
    claimedLeave.leaveType,
    claimedLeave.numberOfDays
  );

  if (!updatedEmployee) {
    // Roll back leave status cleanly if balance is insufficient
    await Leave.findByIdAndUpdate(claimedLeave._id, {
      $set: {
        status: 'Pending',
        adminRemarks: leave.adminRemarks || '',
        reviewedAt: null,
        reviewedBy: null,
      },
    });
    throw new ApiError(
      400,
      `Insufficient ${claimedLeave.leaveType} balance to approve ${claimedLeave.numberOfDays} day(s).`
    );
  }

  const populatedLeave = await Leave.findById(claimedLeave._id)
    .populate('employeeId', 'name email employeeId department designation leaveBalances')
    .populate('reviewedBy', 'name email employeeId')
    .lean();

  res.status(200).json({
    success: true,
    message: `Leave approved and ${claimedLeave.numberOfDays} day(s) deducted from ${updatedEmployee.name}'s ${claimedLeave.leaveType} balance.`,
    leave: populatedLeave,
  });
});

/**
 * @desc    Reject a pending leave request with remarks (no balance deduction)
 * @route   PATCH /api/admin/leaves/:id/reject
 * @access  Private/Admin
 */
const rejectLeave = asyncHandler(async (req, res) => {
  const leave = await Leave.findById(req.params.id);
  if (!leave) {
    throw new ApiError(404, 'Leave request not found.');
  }

  if (leave.status !== 'Pending') {
    throw new ApiError(
      400,
      `Only pending leave requests can be rejected. Current status: ${leave.status}.`
    );
  }

  const remarks = typeof req.body?.adminRemarks === 'string' ? req.body.adminRemarks.trim() : '';
  if (remarks.length < 3) {
    throw new ApiError(400, 'Please provide rejection remarks (at least 3 characters).');
  }

  const updated = await Leave.findOneAndUpdate(
    { _id: leave._id, status: 'Pending' },
    {
      $set: {
        status: 'Rejected',
        adminRemarks: remarks,
        reviewedAt: new Date(),
        reviewedBy: req.user._id,
      },
    },
    { new: true }
  )
    .populate('employeeId', 'name email employeeId department designation leaveBalances')
    .populate('reviewedBy', 'name email employeeId')
    .lean();

  if (!updated) {
    throw new ApiError(409, 'This leave request has already been processed.');
  }

  res.status(200).json({
    success: true,
    message: 'Leave request rejected. No leave balance was deducted.',
    leave: updated,
  });
});

/**
 * @desc    Authorized cancellation of an approved leave request (restores leave balance)
 * @route   PATCH /api/admin/leaves/:id/cancel
 * @access  Private/Admin
 */
const cancelApprovedLeave = asyncHandler(async (req, res) => {
  const leave = await Leave.findById(req.params.id);
  if (!leave) {
    throw new ApiError(404, 'Leave request not found.');
  }

  if (leave.status !== 'Approved' && leave.status !== 'Pending') {
    throw new ApiError(
      400,
      `Cannot cancel a leave request with status "${leave.status}".`
    );
  }

  const wasApproved = leave.status === 'Approved';
  const reason =
    typeof req.body?.cancellationReason === 'string' && req.body.cancellationReason.trim()
      ? req.body.cancellationReason.trim()
      : 'Authorized cancellation by administrator';

  const cancelledLeave = await Leave.findOneAndUpdate(
    { _id: leave._id, status: leave.status },
    {
      $set: {
        status: 'Cancelled',
        cancellationReason: reason,
        cancelledAt: new Date(),
        cancelledBy: req.user._id,
      },
    },
    { new: true }
  );

  if (!cancelledLeave) {
    throw new ApiError(409, 'Leave request status changed while processing.');
  }

  if (wasApproved) {
    await atomicRestoreBalance(
      cancelledLeave.employeeId,
      cancelledLeave.leaveType,
      cancelledLeave.numberOfDays
    );
  }

  const populated = await Leave.findById(cancelledLeave._id)
    .populate('employeeId', 'name email employeeId department designation leaveBalances')
    .populate('reviewedBy', 'name email employeeId')
    .populate('cancelledBy', 'name email employeeId')
    .lean();

  res.status(200).json({
    success: true,
    message: wasApproved
      ? `Approved leave cancelled and ${cancelledLeave.numberOfDays} day(s) restored to employee balance.`
      : 'Leave request cancelled successfully.',
    leave: populated,
  });
});

/**
 * @desc    Generate comprehensive leave reports for admin analytics & export
 * @route   GET /api/admin/reports
 * @access  Private/Admin
 */
const getReports = asyncHandler(async (req, res) => {
  const { year } = req.query;
  const targetYear = Number(year) || new Date().getUTCFullYear();
  const yearStart = new Date(Date.UTC(targetYear, 0, 1));
  const yearEnd = new Date(Date.UTC(targetYear + 1, 0, 1));

  const [employees, departmentStatsRaw, leaveTypeStatsRaw, monthlyStatsRaw, summaryRaw] =
    await Promise.all([
      User.find({ role: 'employee' })
        .select('name email employeeId department designation isActive leaveBalances joiningDate')
        .sort({ department: 1, name: 1 })
        .lean(),
      Leave.aggregate([
        { $match: { startDate: { $gte: yearStart, $lt: yearEnd } } },
        {
          $lookup: {
            from: 'users',
            localField: 'employeeId',
            foreignField: '_id',
            as: 'employee',
          },
        },
        { $unwind: '$employee' },
        {
          $group: {
            _id: '$employee.department',
            totalRequests: { $sum: 1 },
            approvedDays: {
              $sum: { $cond: [{ $eq: ['$status', 'Approved'] }, '$numberOfDays', 0] },
            },
            pendingRequests: { $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] } },
            approvedRequests: { $sum: { $cond: [{ $eq: ['$status', 'Approved'] }, 1, 0] } },
            rejectedRequests: { $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] } },
          },
        },
        { $sort: { approvedDays: -1 } },
      ]),
      Leave.aggregate([
        { $match: { startDate: { $gte: yearStart, $lt: yearEnd } } },
        {
          $group: {
            _id: '$leaveType',
            totalRequests: { $sum: 1 },
            approvedDays: {
              $sum: { $cond: [{ $eq: ['$status', 'Approved'] }, '$numberOfDays', 0] },
            },
            pendingDays: {
              $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, '$numberOfDays', 0] },
            },
          },
        },
        { $sort: { approvedDays: -1 } },
      ]),
      Leave.aggregate([
        { $match: { startDate: { $gte: yearStart, $lt: yearEnd } } },
        {
          $group: {
            _id: { month: { $month: '$startDate' } },
            requests: { $sum: 1 },
            approvedDays: {
              $sum: { $cond: [{ $eq: ['$status', 'Approved'] }, '$numberOfDays', 0] },
            },
          },
        },
        { $sort: { '_id.month': 1 } },
      ]),
      Leave.aggregate([
        { $match: { startDate: { $gte: yearStart, $lt: yearEnd } } },
        {
          $group: {
            _id: null,
            totalRequests: { $sum: 1 },
            totalApprovedDays: {
              $sum: { $cond: [{ $eq: ['$status', 'Approved'] }, '$numberOfDays', 0] },
            },
            approvedCount: { $sum: { $cond: [{ $eq: ['$status', 'Approved'] }, 1, 0] } },
            rejectedCount: { $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] } },
            pendingCount: { $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] } },
          },
        },
      ]),
    ]);

  const monthMap = new Map(monthlyStatsRaw.map((m) => [m._id.month, m]));
  const monthlyTrend = MONTH_NAMES.map((label, idx) => {
    const found = monthMap.get(idx + 1);
    return {
      month: label,
      requests: found ? found.requests : 0,
      approvedDays: found ? found.approvedDays : 0,
    };
  });

  const employeeBalances = employees.map((emp) => ({
    _id: emp._id,
    name: emp.name,
    email: emp.email,
    employeeId: emp.employeeId,
    department: emp.department,
    designation: emp.designation,
    isActive: emp.isActive,
    balanceSummary: computeBalanceSummary(emp),
  }));

  const summary = summaryRaw[0] || {
    totalRequests: 0,
    totalApprovedDays: 0,
    approvedCount: 0,
    rejectedCount: 0,
    pendingCount: 0,
  };

  res.status(200).json({
    success: true,
    year: targetYear,
    summary: {
      ...summary,
      approvalRate:
        summary.approvedCount + summary.rejectedCount > 0
          ? Math.round(
              (summary.approvedCount / (summary.approvedCount + summary.rejectedCount)) * 100
            )
          : 0,
      totalEmployees: employees.length,
    },
    departmentStats: departmentStatsRaw.map((d) => ({
      department: d._id,
      totalRequests: d.totalRequests,
      approvedDays: d.approvedDays,
      pendingRequests: d.pendingRequests,
      approvedRequests: d.approvedRequests,
      rejectedRequests: d.rejectedRequests,
    })),
    leaveTypeStats: leaveTypeStatsRaw.map((t) => ({
      leaveType: t._id,
      totalRequests: t.totalRequests,
      approvedDays: t.approvedDays,
      pendingDays: t.pendingDays,
    })),
    monthlyTrend,
    employeeBalances,
  });
});

module.exports = {
  getDashboard,
  getEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  toggleEmployeeStatus,
  getAllLeaves,
  approveLeave,
  rejectLeave,
  cancelApprovedLeave,
  getReports,
};
