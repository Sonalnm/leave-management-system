const mongoose = require('mongoose');

const LEAVE_TYPES = ['Casual Leave', 'Sick Leave', 'Earned Leave', 'Personal Leave'];
const LEAVE_STATUSES = ['Pending', 'Approved', 'Rejected', 'Cancelled'];

const LEAVE_TYPE_KEY_MAP = {
  'Casual Leave': 'casual',
  'Sick Leave': 'sick',
  'Earned Leave': 'earned',
  'Personal Leave': 'personal',
};

const supportingDocumentSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
  },
  { _id: false }
);

const leaveSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Employee reference is required'],
      index: true,
    },
    leaveType: {
      type: String,
      required: [true, 'Leave type is required'],
      enum: {
        values: LEAVE_TYPES,
        message: 'Invalid leave type selected',
      },
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    numberOfDays: {
      type: Number,
      required: [true, 'Number of days is required'],
      min: [1, 'Leave duration must be at least 1 day'],
    },
    reason: {
      type: String,
      required: [true, 'Reason for leave is required'],
      trim: true,
      minlength: [5, 'Please provide a reason of at least 5 characters'],
      maxlength: [1000, 'Reason cannot exceed 1000 characters'],
    },
    supportingDocument: {
      type: supportingDocumentSchema,
      default: null,
    },
    status: {
      type: String,
      enum: {
        values: LEAVE_STATUSES,
        message: 'Invalid leave status',
      },
      default: 'Pending',
      index: true,
    },
    adminRemarks: {
      type: String,
      trim: true,
      maxlength: [500, 'Admin remarks cannot exceed 500 characters'],
      default: '',
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Cancellation reason cannot exceed 500 characters'],
      default: '',
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

leaveSchema.index({ employeeId: 1, status: 1, startDate: 1, endDate: 1 });
leaveSchema.index({ status: 1, appliedAt: -1 });
leaveSchema.index({ leaveType: 1, status: 1 });
leaveSchema.index({ startDate: 1, endDate: 1 });

leaveSchema.statics.LEAVE_TYPES = LEAVE_TYPES;
leaveSchema.statics.LEAVE_STATUSES = LEAVE_STATUSES;
leaveSchema.statics.LEAVE_TYPE_KEY_MAP = LEAVE_TYPE_KEY_MAP;

module.exports = mongoose.model('Leave', leaveSchema);
