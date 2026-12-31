const User = require('../models/User');
const Leave = require('../models/Leave');
const asyncHandler = require('../utils/asyncHandler');
const { computeBalanceSummary, getPendingDaysByType } = require('../services/balanceService');
const { sanitizeUserPayload } = require('./authController');

/**
 * @desc    Get authenticated employee profile
 * @route   GET /api/employees/profile
 * @access  Private
 */
const getProfile = asyncHandler(async (req, res) => {
  const userData = await sanitizeUserPayload(req.user);
  res.status(200).json({
    success: true,
    profile: userData,
  });
});

/**
 * @desc    Update authenticated employee profile (limited safe fields)
 * @route   PUT /api/employees/profile
 * @access  Private
 */
const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = {};
  if (typeof req.body.name === 'string' && req.body.name.trim()) {
    allowedFields.name = req.body.name.trim();
  }
  if (typeof req.body.phone === 'string') {
    allowedFields.phone = req.body.phone.trim();
  }
  if (typeof req.body.designation === 'string' && req.body.designation.trim()) {
    allowedFields.designation = req.body.designation.trim();
  }

  const updated = await User.findByIdAndUpdate(
    req.user._id,
    { $set: allowedFields },
    { new: true, runValidators: true }
  );

  const userData = await sanitizeUserPayload(updated);

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    profile: userData,
  });
});

/**
 * @desc    Get authenticated employee leave balances + status summary
 * @route   GET /api/employees/leave-balance
 * @access  Private
 */
const getLeaveBalance = asyncHandler(async (req, res) => {
  const [pendingByType, statusCounts, recentLeaves] = await Promise.all([
    getPendingDaysByType(req.user._id),
    Leave.aggregate([
      { $match: { employeeId: req.user._id } },
      { $group: { _id: '$status', count: { $sum: 1 }, days: { $sum: '$numberOfDays' } } },
    ]),
    Leave.find({ employeeId: req.user._id })
      .sort({ appliedAt: -1 })
      .limit(5)
      .populate('reviewedBy', 'name email')
      .lean(),
  ]);

  const balanceSummary = computeBalanceSummary(req.user, pendingByType);

  const counts = { Pending: 0, Approved: 0, Rejected: 0, Cancelled: 0 };
  statusCounts.forEach((row) => {
    counts[row._id] = row.count;
  });

  res.status(200).json({
    success: true,
    balanceSummary,
    leaveBalances: req.user.leaveBalances,
    requestStats: {
      total: counts.Pending + counts.Approved + counts.Rejected + counts.Cancelled,
      pending: counts.Pending,
      approved: counts.Approved,
      rejected: counts.Rejected,
      cancelled: counts.Cancelled,
    },
    recentLeaves,
  });
});

module.exports = {
  getProfile,
  updateProfile,
  getLeaveBalance,
};
