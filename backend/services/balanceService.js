const User = require('../models/User');
const Leave = require('../models/Leave');

const BALANCE_META = [
  { key: 'casual', leaveType: 'Casual Leave', label: 'Casual Leave' },
  { key: 'sick', leaveType: 'Sick Leave', label: 'Sick Leave' },
  { key: 'earned', leaveType: 'Earned Leave', label: 'Earned Leave' },
  { key: 'personal', leaveType: 'Personal Leave', label: 'Personal Leave' },
];

const getBalanceKey = (leaveType) => {
  return Leave.LEAVE_TYPE_KEY_MAP[leaveType] || null;
};

/**
 * Build a detailed leave balance summary for a user, including pending days.
 */
const computeBalanceSummary = (user, pendingByType = {}) => {
  const balances = user.leaveBalances || {};
  let totalAllocated = 0;
  let totalUsed = 0;
  let totalPending = 0;

  const breakdown = BALANCE_META.map(({ key, leaveType, label }) => {
    const entry = balances[key] || { allocated: 0, used: 0 };
    const allocated = Number(entry.allocated) || 0;
    const used = Number(entry.used) || 0;
    const remaining = Math.max(0, allocated - used);
    const pending = Number(pendingByType[leaveType]) || 0;

    totalAllocated += allocated;
    totalUsed += used;
    totalPending += pending;

    return {
      key,
      leaveType,
      label,
      allocated,
      used,
      remaining,
      pending,
      availableAfterPending: Math.max(0, remaining - pending),
    };
  });

  const totalRemaining = Math.max(0, totalAllocated - totalUsed);

  return {
    breakdown,
    totals: {
      allocated: totalAllocated,
      used: totalUsed,
      remaining: totalRemaining,
      pending: totalPending,
    },
    raw: {
      casual: { allocated: balances.casual?.allocated || 0, used: balances.casual?.used || 0 },
      sick: { allocated: balances.sick?.allocated || 0, used: balances.sick?.used || 0 },
      earned: { allocated: balances.earned?.allocated || 0, used: balances.earned?.used || 0 },
      personal: { allocated: balances.personal?.allocated || 0, used: balances.personal?.used || 0 },
    },
  };
};

/**
 * Fetch pending leave day totals grouped by leaveType for one employee.
 */
const getPendingDaysByType = async (userId) => {
  const rows = await Leave.aggregate([
    { $match: { employeeId: userId, status: 'Pending' } },
    { $group: { _id: '$leaveType', days: { $sum: '$numberOfDays' } } },
  ]);

  return rows.reduce((acc, row) => {
    acc[row._id] = row.days;
    return acc;
  }, {});
};

/**
 * Atomically deduct leave balance if and only if sufficient remaining balance exists.
 * Works on both standalone MongoDB and replica sets/Atlas.
 */
const atomicDeductBalance = async (userId, leaveType, days) => {
  const key = getBalanceKey(leaveType);
  if (!key) throw new Error(`Invalid leave type: ${leaveType}`);

  const allocatedField = `$leaveBalances.${key}.allocated`;
  const usedField = `$leaveBalances.${key}.used`;
  const incField = `leaveBalances.${key}.used`;

  const updatedUser = await User.findOneAndUpdate(
    {
      _id: userId,
      $expr: {
        $gte: [{ $subtract: [allocatedField, usedField] }, days],
      },
    },
    { $inc: { [incField]: days } },
    { new: true }
  );

  return updatedUser;
};

/**
 * Atomically restore leave balance when an approved leave is cancelled (clamped at 0).
 */
const atomicRestoreBalance = async (userId, leaveType, days) => {
  const key = getBalanceKey(leaveType);
  if (!key) throw new Error(`Invalid leave type: ${leaveType}`);

  const updatedUser = await User.findOneAndUpdate(
    { _id: userId },
    [
      {
        $set: {
          [`leaveBalances.${key}.used`]: {
            $max: [0, { $subtract: [`$leaveBalances.${key}.used`, days] }],
          },
        },
      },
    ],
    { new: true }
  );

  return updatedUser;
};

module.exports = {
  BALANCE_META,
  getBalanceKey,
  computeBalanceSummary,
  getPendingDaysByType,
  atomicDeductBalance,
  atomicRestoreBalance,
};
