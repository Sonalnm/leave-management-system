const express = require('express');
const { body } = require('express-validator');
const {
  getProfile,
  updateProfile,
  getLeaveBalance,
} = require('../controllers/employeeController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/profile', getProfile);

router.put(
  '/profile',
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Name must be between 2 and 100 characters.'),
    body('phone')
      .optional()
      .trim()
      .isLength({ max: 25 })
      .withMessage('Phone number cannot exceed 25 characters.'),
    body('designation')
      .optional()
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage('Designation must be between 2 and 80 characters.'),
    validateRequest,
  ],
  updateProfile
);

router.get('/leave-balance', getLeaveBalance);

module.exports = router;
