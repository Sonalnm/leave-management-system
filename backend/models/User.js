const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const balanceEntrySchema = new mongoose.Schema(
  {
    allocated: {
      type: Number,
      required: true,
      min: [0, 'Allocated leave cannot be negative'],
      default: 0,
    },
    used: {
      type: Number,
      required: true,
      min: [0, 'Used leave cannot be negative'],
      default: 0,
    },
  },
  { _id: false }
);

const DEFAULT_ALLOCATIONS = {
  casual: 12,
  sick: 10,
  earned: 15,
  personal: 5,
};

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    employeeId: {
      type: String,
      required: [true, 'Employee ID is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [30, 'Employee ID cannot exceed 30 characters'],
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      maxlength: [80, 'Department cannot exceed 80 characters'],
    },
    designation: {
      type: String,
      required: [true, 'Designation is required'],
      trim: true,
      maxlength: [80, 'Designation cannot exceed 80 characters'],
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [25, 'Phone number cannot exceed 25 characters'],
      default: '',
    },
    joiningDate: {
      type: Date,
      required: [true, 'Joining date is required'],
      default: Date.now,
    },
    role: {
      type: String,
      enum: {
        values: ['employee', 'admin'],
        message: 'Role must be either employee or admin',
      },
      default: 'employee',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    leaveBalances: {
      casual: {
        type: balanceEntrySchema,
        default: () => ({ allocated: DEFAULT_ALLOCATIONS.casual, used: 0 }),
      },
      sick: {
        type: balanceEntrySchema,
        default: () => ({ allocated: DEFAULT_ALLOCATIONS.sick, used: 0 }),
      },
      earned: {
        type: balanceEntrySchema,
        default: () => ({ allocated: DEFAULT_ALLOCATIONS.earned, used: 0 }),
      },
      personal: {
        type: balanceEntrySchema,
        default: () => ({ allocated: DEFAULT_ALLOCATIONS.personal, used: 0 }),
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
    toObject: { virtuals: true },
  }
);

userSchema.index({ department: 1, role: 1 });
userSchema.index({ isActive: 1 });
userSchema.index({ name: 'text', email: 'text', employeeId: 'text', department: 'text' });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.statics.DEFAULT_ALLOCATIONS = DEFAULT_ALLOCATIONS;

module.exports = mongoose.model('User', userSchema);
