const express = require('express');
const {
  applyLeave,
  getMyLeaves,
  getLeaveById,
  downloadDocument,
  cancelLeave,
} = require('../controllers/leaveController');
const { protect } = require('../middleware/authMiddleware');
const { handleSupportingDocument } = require('../middleware/uploadMiddleware');
const { validateObjectId } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.post('/apply', handleSupportingDocument, applyLeave);
router.get('/my-leaves', getMyLeaves);
router.get('/:id/document', validateObjectId('id'), downloadDocument);
router.get('/:id', validateObjectId('id'), getLeaveById);
router.put('/:id/cancel', validateObjectId('id'), cancelLeave);

module.exports = router;
