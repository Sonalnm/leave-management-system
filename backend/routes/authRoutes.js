const express = require('express');
const { body } = require('express-validator');
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/register',
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Full name is required.')
      .isLength({ min: 2, max: 100 })
      .withMessage('Full name must be between 2 and 100 characters.'),
    body('email').trim().isEmail().withMessage('Please enter a valid email address.').normalizeEmail(),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long.'),
    body('department')
      .optional()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Department must be between 2 and 80 characters.'),
    body('designation')
      .optional()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Designation must be between 2 and 80 characters.'),
    body('employeeId')
      .optional()
      .trim()
      .isLength({ min: 3, max: 30 })
      .withMessage('Employee ID must be between 3 and 30 characters.'),
    validateRequest,
  ],
  register
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address.').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required.'),
    body('role')
      .optional()
      .isIn(['employee', 'admin'])
      .withMessage('Invalid role specified.'),
    validateRequest,
  ],
  login
);

router.get('/me', protect, getMe);

module.exports = router;
