const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { generateToken } = require('../utils/tokenUtils');
const { computeBalanceSummary, getPendingDaysByType } = require('../services/balanceService');

const sanitizeUserPayload = async (user) => {
  const pendingByType = await getPendingDaysByType(user._id);
  const balanceSummary = computeBalanceSummary(user, pendingByType);
  return {
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    employeeId: user.employeeId,
    department: user.department,
    designation: user.designation,
    phone: user.phone || '',
    joiningDate: user.joiningDate,
    role: user.role,
    isActive: user.isActive,
    leaveBalances: user.leaveBalances,
    balanceSummary,
    createdAt: user.createdAt,
  };
};

/**
 * Generate a unique employee ID if not explicitly supplied during self-registration.
 */
const generateEmployeeId = async () => {
  const count = await User.countDocuments();
  let candidateNum = 1001 + count;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = `EMP-${candidateNum}`;
    // eslint-disable-next-line no-await-in-loop
    const exists = await User.exists({ employeeId: candidate });
    if (!exists) return candidate;
    candidateNum += 1;
  }
  return `EMP-${Date.now().toString().slice(-6)}`;
};

/**
 * @desc    Register a new employee account
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, employeeId, department, designation, joiningDate, phone } =
    req.body;

  const normalizedEmail = String(email).trim().toLowerCase();
  const existingEmail = await User.findOne({ email: normalizedEmail });
  if (existingEmail) {
    throw new ApiError(409, 'An account with this email address already exists.');
  }

  let finalEmployeeId = employeeId ? String(employeeId).trim().toUpperCase() : await generateEmployeeId();
  const existingEmpId = await User.findOne({ employeeId: finalEmployeeId });
  if (existingEmpId) {
    throw new ApiError(409, `Employee ID "${finalEmployeeId}" is already registered.`);
  }

  // Self-registration is strictly restricted to the 'employee' role to prevent privilege escalation.
  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password,
    employeeId: finalEmployeeId,
    department: String(department || 'Engineering').trim(),
    designation: String(designation || 'Software Engineer').trim(),
    phone: phone ? String(phone).trim() : '',
    joiningDate: joiningDate ? new Date(joiningDate) : new Date(),
    role: 'employee',
    isActive: true,
  });

  const token = generateToken(user);
  const userData = await sanitizeUserPayload(user);

  res.status(201).json({
    success: true,
    message: 'Account registered successfully.',
    token,
    user: userData,
  });
});

/**
 * @desc    Authenticate user & return JWT
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = asyncHandler(async (req, res) => {
  const { email, password, role } = req.body;

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      'Your account has been deactivated. Please contact your HR administrator.'
    );
  }

  // Optional role check when logging in via Employee / Admin portal selector
  if (role && ['employee', 'admin'].includes(role) && user.role !== role) {
    const portalLabel = role === 'admin' ? 'Admin' : 'Employee';
    throw new ApiError(
      403,
      `This account is not authorized for the ${portalLabel} portal. Please switch to the correct role tab.`
    );
  }

  const token = generateToken(user);
  const userData = await sanitizeUserPayload(user);

  res.status(200).json({
    success: true,
    message: 'Login successful.',
    token,
    user: userData,
  });
});

/**
 * @desc    Get current authenticated user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = asyncHandler(async (req, res) => {
  const userData = await sanitizeUserPayload(req.user);

  res.status(200).json({
    success: true,
    user: userData,
  });
});

module.exports = {
  register,
  login,
  getMe,
  sanitizeUserPayload,
};
