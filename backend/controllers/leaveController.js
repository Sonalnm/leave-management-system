const path = require('path');
const fs = require('fs');
const Leave = require('../models/Leave');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parseUTCDate, getTodayUTC, calculateLeaveDays, formatDateISO } = require('../utils/dateUtils');
const { getBalanceKey, computeBalanceSummary, getPendingDaysByType } = require('../services/balanceService');
const { findOverlappingLeave, escapeRegex } = require('../services/leaveService');
const { uploadDir } = require('../config/env');

const removeUploadedFile = (file) => {
  if (file && file.path && fs.existsSync(file.path)) {
    fs.unlink(file.path, () => {});
  }
};

/**
 * @desc    Apply for a new leave request
 * @route   POST /api/leaves/apply
 * @access  Private (Employee / Admin for own leave)
 */
const applyLeave = asyncHandler(async (req, res) => {
  const { leaveType, startDate: startRaw, endDate: endRaw, reason } = req.body;

  // Validate leave type
  if (!Leave.LEAVE_TYPES.includes(leaveType)) {
    removeUploadedFile(req.file);
    throw new ApiError(400, `Invalid leave type. Choose from: ${Leave.LEAVE_TYPES.join(', ')}.`);
  }

  // Parse and validate dates
  const startDate = parseUTCDate(startRaw);
  const endDate = parseUTCDate(endRaw);

  if (!startDate || !endDate) {
    removeUploadedFile(req.file);
    throw new ApiError(400, 'Please provide valid start and end dates.');
  }

  const today = getTodayUTC();
  if (startDate < today) {
    removeUploadedFile(req.file);
    throw new ApiError(400, 'Start date cannot be in the past.');
  }

  if (endDate < startDate) {
    removeUploadedFile(req.file);
    throw new ApiError(400, 'End date cannot be earlier than start date.');
  }

  const numberOfDays = calculateLeaveDays(startDate, endDate);
  if (numberOfDays < 1) {
    removeUploadedFile(req.file);
    throw new ApiError(400, 'Leave duration must be at least 1 day.');
  }

  // Validate reason
  const cleanReason = typeof reason === 'string' ? reason.trim() : '';
  if (cleanReason.length < 5) {
    removeUploadedFile(req.file);
    throw new ApiError(400, 'Please provide a clear reason (at least 5 characters).');
  }

  // Check overlapping / duplicate leave requests
  const { conflict, isExactDuplicate, existingLeave } = await findOverlappingLeave(
    req.user._id,
    startDate,
    endDate
  );

  if (conflict) {
    removeUploadedFile(req.file);
    const rangeStr = `${formatDateISO(existingLeave.startDate)} to ${formatDateISO(
      existingLeave.endDate
    )}`;
    if (isExactDuplicate) {
      throw new ApiError(
        409,
        `You already have a ${existingLeave.status.toLowerCase()} leave application for the exact same dates (${rangeStr}).`
      );
    }
    throw new ApiError(
      409,
      `Your request overlaps with an existing ${existingLeave.status.toLowerCase()} ${existingLeave.leaveType} (${rangeStr}).`
    );
  }

  // Check available leave balance (remaining = allocated - used; balance deducted only on approval)
  const balanceKey = getBalanceKey(leaveType);
  const balanceEntry = req.user.leaveBalances?.[balanceKey] || { allocated: 0, used: 0 };
  const remaining = Math.max(0, balanceEntry.allocated - balanceEntry.used);

  if (numberOfDays > remaining) {
    removeUploadedFile(req.file);
    throw new ApiError(
      400,
      `Insufficient ${leaveType} balance. You requested ${numberOfDays} day(s), but only ${remaining} day(s) remain.`
    );
  }

  // Check pending days so the employee is warned if total pending + requested exceeds remaining
  const pendingByType = await getPendingDaysByType(req.user._id);
  const pendingForType = Number(pendingByType[leaveType]) || 0;
  if (numberOfDays + pendingForType > remaining) {
    removeUploadedFile(req.file);
    throw new ApiError(
      400,
      `You already have ${pendingForType} day(s) of pending ${leaveType}. With this ${numberOfDays}-day request, total pending would exceed your ${remaining} remaining day(s).`
    );
  }

  const supportingDocument = req.file
    ? {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
      }
    : null;

  const leave = await Leave.create({
    employeeId: req.user._id,
    leaveType,
    startDate,
    endDate,
    numberOfDays,
    reason: cleanReason,
    supportingDocument,
    status: 'Pending',
    appliedAt: new Date(),
  });

  const updatedPendingByType = await getPendingDaysByType(req.user._id);
  const balanceSummary = computeBalanceSummary(req.user, updatedPendingByType);

  res.status(201).json({
    success: true,
    message: 'Leave application submitted successfully and is pending approval.',
    leave,
    balanceSummary,
  });
});

/**
 * @desc    Get leave history for the logged-in employee
 * @route   GET /api/leaves/my-leaves
 * @access  Private
 */
const getMyLeaves = asyncHandler(async (req, res) => {
  const { status, leaveType, search, sortBy = 'appliedAt', sortOrder = 'desc' } = req.query;

  const filter = { employeeId: req.user._id };

  if (status && status !== 'All' && Leave.LEAVE_STATUSES.includes(status)) {
    filter.status = status;
  }

  if (leaveType && leaveType !== 'All' && Leave.LEAVE_TYPES.includes(leaveType)) {
    filter.leaveType = leaveType;
  }

  if (search && String(search).trim()) {
    const safeRegex = new RegExp(escapeRegex(String(search).trim()), 'i');
    filter.$or = [{ reason: safeRegex }, { leaveType: safeRegex }, { adminRemarks: safeRegex }];
  }

  const allowedSortFields = new Set([
    'appliedAt',
    'startDate',
    'endDate',
    'numberOfDays',
    'status',
    'leaveType',
  ]);
  const sortField = allowedSortFields.has(sortBy) ? sortBy : 'appliedAt';
  const direction = sortOrder === 'asc' ? 1 : -1;

  const leaves = await Leave.find(filter)
    .sort({ [sortField]: direction })
    .populate('reviewedBy', 'name email employeeId')
    .lean();

  res.status(200).json({
    success: true,
    count: leaves.length,
    leaves,
  });
});

/**
 * @desc    Get single leave request details (owner or admin only)
 * @route   GET /api/leaves/:id
 * @access  Private
 */
const getLeaveById = asyncHandler(async (req, res) => {
  const leave = await Leave.findById(req.params.id)
    .populate('employeeId', 'name email employeeId department designation leaveBalances')
    .populate('reviewedBy', 'name email employeeId')
    .populate('cancelledBy', 'name email employeeId');

  if (!leave) {
    throw new ApiError(404, 'Leave request not found.');
  }

  const ownerId = leave.employeeId._id ? leave.employeeId._id.toString() : leave.employeeId.toString();
  if (req.user.role !== 'admin' && ownerId !== req.user._id.toString()) {
    throw new ApiError(403, 'Access denied. You can only view your own leave requests.');
  }

  res.status(200).json({
    success: true,
    leave,
  });
});

/**
 * @desc    Download/view supporting document (owner or admin only)
 * @route   GET /api/leaves/:id/document
 * @access  Private
 */
const downloadDocument = asyncHandler(async (req, res) => {
  const leave = await Leave.findById(req.params.id).lean();
  if (!leave) {
    throw new ApiError(404, 'Leave request not found.');
  }

  if (req.user.role !== 'admin' && leave.employeeId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Access denied.');
  }

  if (!leave.supportingDocument || !leave.supportingDocument.filename) {
    throw new ApiError(404, 'No supporting document attached to this leave request.');
  }

  const safeFilename = path.basename(leave.supportingDocument.filename);
  const resolvedPath = path.resolve(uploadDir, safeFilename);
  if (!resolvedPath.startsWith(uploadDir) || !fs.existsSync(resolvedPath)) {
    throw new ApiError(404, 'Supporting document file could not be found on the server.');
  }

  res.download(resolvedPath, leave.supportingDocument.originalName || safeFilename);
});

/**
 * @desc    Cancel a pending leave request (owner only; approved leaves require admin authorization)
 * @route   PUT /api/leaves/:id/cancel
 * @access  Private
 */
const cancelLeave = asyncHandler(async (req, res) => {
  const leave = await Leave.findById(req.params.id);
  if (!leave) {
    throw new ApiError(404, 'Leave request not found.');
  }

  if (leave.employeeId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only cancel your own leave requests.');
  }

  if (leave.status === 'Cancelled') {
    throw new ApiError(400, 'This leave request has already been cancelled.');
  }

  if (leave.status === 'Rejected') {
    throw new ApiError(400, 'Rejected leave requests cannot be cancelled.');
  }

  if (leave.status === 'Approved') {
    throw new ApiError(
      403,
      'Approved leaves require administrator authorization to cancel and restore leave balance. Please contact HR.'
    );
  }

  const cancellationReason =
    typeof req.body?.cancellationReason === 'string' ? req.body.cancellationReason.trim() : '';

  const updated = await Leave.findOneAndUpdate(
    { _id: leave._id, employeeId: req.user._id, status: 'Pending' },
    {
      $set: {
        status: 'Cancelled',
        cancellationReason: cancellationReason || 'Cancelled by employee',
        cancelledAt: new Date(),
        cancelledBy: req.user._id,
      },
    },
    { new: true }
  );

  if (!updated) {
    throw new ApiError(409, 'Leave request status has changed and could not be cancelled.');
  }

  res.status(200).json({
    success: true,
    message: 'Pending leave request cancelled successfully.',
    leave: updated,
  });
});

module.exports = {
  applyLeave,
  getMyLeaves,
  getLeaveById,
  downloadDocument,
  cancelLeave,
};
