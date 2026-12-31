const express = require('express');
const { body } = require('express-validator');
const {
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
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { validateRequest, validateObjectId } = require('../middleware/validateMiddleware');

const router = express.Router();

// All admin routes require authentication AND admin role
router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboard);
router.get('/reports', getReports);

// Employee management
router.get('/employees', getEmployees);
router.get('/employees/:id', validateObjectId('id'), getEmployeeById);

router.post(
  '/employees',
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Full name is required.')
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters.'),
    body('email').trim().isEmail().withMessage('Valid email address is required.').normalizeEmail(),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Initial password must be at least 6 characters.'),
    body('employeeId').trim().notEmpty().withMessage('Employee ID is required.'),
    body('department').trim().notEmpty().withMessage('Department is required.'),
    body('designation').trim().notEmpty().withMessage('Designation is required.'),
    body('role')
      .optional()
      .isIn(['employee', 'admin'])
      .withMessage('Role must be employee or admin.'),
    validateRequest,
  ],
  createEmployee
);

router.put(
  '/employees/:id',
  [
    validateObjectId('id'),
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters.'),
    body('email').optional().trim().isEmail().withMessage('Please enter a valid email address.'),
    body('role')
      .optional()
      .isIn(['employee', 'admin'])
      .withMessage('Role must be employee or admin.'),
    validateRequest,
  ],
  updateEmployee
);

router.patch('/employees/:id/status', validateObjectId('id'), toggleEmployeeStatus);

// Leave request management
router.get('/leaves', getAllLeaves);
router.patch('/leaves/:id/approve', validateObjectId('id'), approveLeave);
router.patch(
  '/leaves/:id/reject',
  [
    validateObjectId('id'),
    body('adminRemarks')
      .trim()
      .isLength({ min: 3, max: 500 })
      .withMessage('Rejection remarks must be between 3 and 500 characters.'),
    validateRequest,
  ],
  rejectLeave
);
router.patch('/leaves/:id/cancel', validateObjectId('id'), cancelApprovedLeave);

module.exports = router;
