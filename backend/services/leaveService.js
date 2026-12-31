const Leave = require('../models/Leave');
const { formatDateISO } = require('../utils/dateUtils');

/**
 * Check if an employee already has an overlapping Pending or Approved leave request.
 * Returns { conflict, isExactDuplicate, existingLeave }
 */
const findOverlappingLeave = async (employeeId, startDate, endDate, excludeLeaveId = null) => {
  const query = {
    employeeId,
    status: { $in: ['Pending', 'Approved'] },
    startDate: { $lte: endDate },
    endDate: { $gte: startDate },
  };

  if (excludeLeaveId) {
    query._id = { $ne: excludeLeaveId };
  }

  const existing = await Leave.findOne(query).sort({ startDate: 1 }).lean();
  if (!existing) {
    return { conflict: false, isExactDuplicate: false, existingLeave: null };
  }

  const isExactDuplicate =
    formatDateISO(existing.startDate) === formatDateISO(startDate) &&
    formatDateISO(existing.endDate) === formatDateISO(endDate);

  return { conflict: true, isExactDuplicate, existingLeave: existing };
};

/**
 * Escape regex special characters for safe search queries.
 */
const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = {
  findOverlappingLeave,
  escapeRegex,
};
