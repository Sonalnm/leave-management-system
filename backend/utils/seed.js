const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Leave = require('../models/Leave');
const { MS_PER_DAY } = require('../utils/dateUtils');

const todayUTC = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
};

const addDays = (base, offset) => new Date(base.getTime() + offset * MS_PER_DAY);

const seedDatabase = async () => {
  const shouldReset = process.argv.includes('--reset');
  await connectDB();

  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !shouldReset) {
    console.log(
      `[Seed] Database already contains ${existingUsers} user(s). Skipping seed. Use "node utils/seed.js --reset" to reset demo data.`
    );
    await mongoose.connection.close();
    return;
  }

  if (shouldReset) {
    console.log('[Seed] Resetting existing Users and Leaves collections...');
    await Promise.all([Leave.deleteMany({}), User.deleteMany({})]);
  }

  const today = todayUTC();

  // Create Admin & Employees
  const usersToCreate = [
    {
      name: 'Priya Sharma',
      email: 'admin@company.com',
      password: process.env.DEMO_ADMIN_PASSWORD || 'Admin@123',
      employeeId: 'EMP-0001',
      department: 'Human Resources',
      designation: 'HR Director',
      phone: '+91 98765 00001',
      joiningDate: new Date(Date.UTC(2021, 2, 15)),
      role: 'admin',
      isActive: true,
      leaveBalances: {
        casual: { allocated: 12, used: 0 },
        sick: { allocated: 10, used: 0 },
        earned: { allocated: 15, used: 0 },
        personal: { allocated: 5, used: 0 },
      },
    },
    {
      name: 'Aarav Patel',
      email: 'employee@company.com',
      password: process.env.DEMO_EMPLOYEE_PASSWORD || 'Employee@123',
      employeeId: 'EMP-1001',
      department: 'Engineering',
      designation: 'Senior Software Engineer',
      phone: '+91 98765 10001',
      joiningDate: new Date(Date.UTC(2023, 0, 10)),
      role: 'employee',
      isActive: true,
      leaveBalances: {
        casual: { allocated: 12, used: 0 },
        sick: { allocated: 10, used: 0 },
        earned: { allocated: 15, used: 0 },
        personal: { allocated: 5, used: 0 },
      },
    },
    {
      name: 'Maya Krishnan',
      email: 'maya.krishnan@company.com',
      password: process.env.DEMO_EMPLOYEE_PASSWORD || 'Employee@123',
      employeeId: 'EMP-1002',
      department: 'Design',
      designation: 'Lead Product Designer',
      phone: '+91 98765 10002',
      joiningDate: new Date(Date.UTC(2022, 6, 4)),
      role: 'employee',
      isActive: true,
      leaveBalances: {
        casual: { allocated: 12, used: 0 },
        sick: { allocated: 10, used: 0 },
        earned: { allocated: 15, used: 0 },
        personal: { allocated: 5, used: 0 },
      },
    },
    {
      name: 'Rohan Mehta',
      email: 'rohan.mehta@company.com',
      password: process.env.DEMO_EMPLOYEE_PASSWORD || 'Employee@123',
      employeeId: 'EMP-1003',
      department: 'Engineering',
      designation: 'Backend Engineer',
      phone: '+91 98765 10003',
      joiningDate: new Date(Date.UTC(2023, 8, 18)),
      role: 'employee',
      isActive: true,
      leaveBalances: {
        casual: { allocated: 12, used: 0 },
        sick: { allocated: 10, used: 0 },
        earned: { allocated: 15, used: 0 },
        personal: { allocated: 5, used: 0 },
      },
    },
    {
      name: 'Ananya Verma',
      email: 'ananya.verma@company.com',
      password: process.env.DEMO_EMPLOYEE_PASSWORD || 'Employee@123',
      employeeId: 'EMP-1004',
      department: 'Product',
      designation: 'Product Manager',
      phone: '+91 98765 10004',
      joiningDate: new Date(Date.UTC(2022, 10, 1)),
      role: 'employee',
      isActive: true,
      leaveBalances: {
        casual: { allocated: 12, used: 0 },
        sick: { allocated: 10, used: 0 },
        earned: { allocated: 15, used: 0 },
        personal: { allocated: 5, used: 0 },
      },
    },
    {
      name: 'Kabir Nair',
      email: 'kabir.nair@company.com',
      password: process.env.DEMO_EMPLOYEE_PASSWORD || 'Employee@123',
      employeeId: 'EMP-1005',
      department: 'Marketing',
      designation: 'Growth Marketing Lead',
      phone: '+91 98765 10005',
      joiningDate: new Date(Date.UTC(2024, 1, 12)),
      role: 'employee',
      isActive: true,
      leaveBalances: {
        casual: { allocated: 12, used: 0 },
        sick: { allocated: 10, used: 0 },
        earned: { allocated: 15, used: 0 },
        personal: { allocated: 5, used: 0 },
      },
    },
    {
      name: 'Sneha Joshi',
      email: 'sneha.joshi@company.com',
      password: process.env.DEMO_EMPLOYEE_PASSWORD || 'Employee@123',
      employeeId: 'EMP-1006',
      department: 'Finance',
      designation: 'Financial Analyst',
      phone: '+91 98765 10006',
      joiningDate: new Date(Date.UTC(2023, 4, 22)),
      role: 'employee',
      isActive: false,
      leaveBalances: {
        casual: { allocated: 12, used: 0 },
        sick: { allocated: 10, used: 0 },
        earned: { allocated: 15, used: 0 },
        personal: { allocated: 5, used: 0 },
      },
    },
  ];

  const createdUsers = [];
  for (const data of usersToCreate) {
    // eslint-disable-next-line no-await-in-loop
    const user = await User.create(data);
    createdUsers.push(user);
  }

  const byEmail = new Map(createdUsers.map((u) => [u.email, u]));
  const admin = byEmail.get('admin@company.com');
  const aarav = byEmail.get('employee@company.com');
  const maya = byEmail.get('maya.krishnan@company.com');
  const rohan = byEmail.get('rohan.mehta@company.com');
  const ananya = byEmail.get('ananya.verma@company.com');
  const kabir = byEmail.get('kabir.nair@company.com');
  const sneha = byEmail.get('sneha.joshi@company.com');

  const sampleLeaves = [
    // Aarav Patel (demo employee)
    {
      employeeId: aarav._id,
      leaveType: 'Casual Leave',
      startDate: addDays(today, -62),
      endDate: addDays(today, -60),
      numberOfDays: 3,
      reason: 'Attending my cousin’s wedding ceremony in Jaipur.',
      status: 'Approved',
      adminRemarks: 'Approved. Enjoy the celebrations!',
      appliedAt: addDays(today, -70),
      reviewedAt: addDays(today, -68),
      reviewedBy: admin._id,
    },
    {
      employeeId: aarav._id,
      leaveType: 'Sick Leave',
      startDate: addDays(today, -28),
      endDate: addDays(today, -27),
      numberOfDays: 2,
      reason: 'Recovering from seasonal viral fever and fatigue.',
      status: 'Approved',
      adminRemarks: 'Approved. Get well soon.',
      appliedAt: addDays(today, -29),
      reviewedAt: addDays(today, -28),
      reviewedBy: admin._id,
    },
    {
      employeeId: aarav._id,
      leaveType: 'Earned Leave',
      startDate: addDays(today, 14),
      endDate: addDays(today, 17),
      numberOfDays: 4,
      reason: 'Planned annual family vacation to Himachal Pradesh.',
      status: 'Pending',
      adminRemarks: '',
      appliedAt: addDays(today, -2),
    },
    {
      employeeId: aarav._id,
      leaveType: 'Personal Leave',
      startDate: addDays(today, -12),
      endDate: addDays(today, -12),
      numberOfDays: 1,
      reason: 'Need a day off for urgent apartment registration paperwork.',
      status: 'Rejected',
      adminRemarks: 'Critical Q4 release deployment scheduled on this date. Please reschedule.',
      appliedAt: addDays(today, -18),
      reviewedAt: addDays(today, -16),
      reviewedBy: admin._id,
    },

    // Maya Krishnan (currently on leave today!)
    {
      employeeId: maya._id,
      leaveType: 'Earned Leave',
      startDate: addDays(today, -1),
      endDate: addDays(today, 2),
      numberOfDays: 4,
      reason: 'Year-end family trip to Kerala.',
      status: 'Approved',
      adminRemarks: 'Handover confirmed with design team. Approved.',
      appliedAt: addDays(today, -15),
      reviewedAt: addDays(today, -12),
      reviewedBy: admin._id,
    },
    {
      employeeId: maya._id,
      leaveType: 'Casual Leave',
      startDate: addDays(today, -48),
      endDate: addDays(today, -47),
      numberOfDays: 2,
      reason: 'Short weekend getaway with family.',
      status: 'Approved',
      adminRemarks: 'Approved.',
      appliedAt: addDays(today, -54),
      reviewedAt: addDays(today, -52),
      reviewedBy: admin._id,
    },
    {
      employeeId: maya._id,
      leaveType: 'Sick Leave',
      startDate: addDays(today, 9),
      endDate: addDays(today, 9),
      numberOfDays: 1,
      reason: 'Scheduled dental procedure and follow-up rest.',
      status: 'Pending',
      adminRemarks: '',
      appliedAt: addDays(today, -1),
    },

    // Rohan Mehta
    {
      employeeId: rohan._id,
      leaveType: 'Sick Leave',
      startDate: addDays(today, -88),
      endDate: addDays(today, -86),
      numberOfDays: 3,
      reason: 'Severe migraine and doctor advised complete rest.',
      status: 'Approved',
      adminRemarks: 'Approved.',
      appliedAt: addDays(today, -89),
      reviewedAt: addDays(today, -88),
      reviewedBy: admin._id,
    },
    {
      employeeId: rohan._id,
      leaveType: 'Casual Leave',
      startDate: addDays(today, 5),
      endDate: addDays(today, 6),
      numberOfDays: 2,
      reason: 'Home relocation and internet installation appointment.',
      status: 'Pending',
      adminRemarks: '',
      appliedAt: addDays(today, -3),
    },
    {
      employeeId: rohan._id,
      leaveType: 'Personal Leave',
      startDate: addDays(today, -20),
      endDate: addDays(today, -19),
      numberOfDays: 2,
      reason: 'Attending university convocation ceremony.',
      status: 'Approved',
      adminRemarks: 'Congratulations! Approved.',
      appliedAt: addDays(today, -34),
      reviewedAt: addDays(today, -32),
      reviewedBy: admin._id,
    },

    // Ananya Verma (also currently on leave today!)
    {
      employeeId: ananya._id,
      leaveType: 'Casual Leave',
      startDate: today,
      endDate: addDays(today, 1),
      numberOfDays: 2,
      reason: 'Attending sister’s graduation event.',
      status: 'Approved',
      adminRemarks: 'Approved.',
      appliedAt: addDays(today, -9),
      reviewedAt: addDays(today, -7),
      reviewedBy: admin._id,
    },
    {
      employeeId: ananya._id,
      leaveType: 'Earned Leave',
      startDate: addDays(today, -110),
      endDate: addDays(today, -106),
      numberOfDays: 5,
      reason: 'International travel with family.',
      status: 'Approved',
      adminRemarks: 'Approved.',
      appliedAt: addDays(today, -135),
      reviewedAt: addDays(today, -130),
      reviewedBy: admin._id,
    },
    {
      employeeId: ananya._id,
      leaveType: 'Sick Leave',
      startDate: addDays(today, -40),
      endDate: addDays(today, -40),
      numberOfDays: 1,
      reason: 'Food poisoning recovery.',
      status: 'Cancelled',
      cancellationReason: 'Felt better and worked remotely.',
      appliedAt: addDays(today, -41),
      cancelledAt: addDays(today, -40),
      cancelledBy: ananya._id,
    },

    // Kabir Nair
    {
      employeeId: kabir._id,
      leaveType: 'Casual Leave',
      startDate: addDays(today, 21),
      endDate: addDays(today, 23),
      numberOfDays: 3,
      reason: 'Visiting parents for annual family gathering.',
      status: 'Pending',
      adminRemarks: '',
      appliedAt: addDays(today, -1),
    },
    {
      employeeId: kabir._id,
      leaveType: 'Earned Leave',
      startDate: addDays(today, -75),
      endDate: addDays(today, -72),
      numberOfDays: 4,
      reason: 'Trekking expedition in Uttarakhand.',
      status: 'Approved',
      adminRemarks: 'Approved. Have a safe trip.',
      appliedAt: addDays(today, -95),
      reviewedAt: addDays(today, -92),
      reviewedBy: admin._id,
    },
    {
      employeeId: kabir._id,
      leaveType: 'Personal Leave',
      startDate: addDays(today, -32),
      endDate: addDays(today, -30),
      numberOfDays: 3,
      reason: 'Unplanned personal travel request during product launch week.',
      status: 'Rejected',
      adminRemarks: 'Overlaps with major campaign launch. Kindly request alternate dates.',
      appliedAt: addDays(today, -38),
      reviewedAt: addDays(today, -36),
      reviewedBy: admin._id,
    },

    // Sneha Joshi (historical approved leave before deactivation)
    {
      employeeId: sneha._id,
      leaveType: 'Casual Leave',
      startDate: addDays(today, -100),
      endDate: addDays(today, -99),
      numberOfDays: 2,
      reason: 'Personal errands and bank work.',
      status: 'Approved',
      adminRemarks: 'Approved.',
      appliedAt: addDays(today, -105),
      reviewedAt: addDays(today, -103),
      reviewedBy: admin._id,
    },
  ];

  await Leave.insertMany(sampleLeaves);

  // Sync each user's used balances directly from Approved leaves so DB is 100% consistent
  const approvedLeaves = await Leave.find({ status: 'Approved' }).lean();
  const usedMap = new Map();

  for (const lv of approvedLeaves) {
    const uid = lv.employeeId.toString();
    const key = Leave.LEAVE_TYPE_KEY_MAP[lv.leaveType];
    if (!usedMap.has(uid)) {
      usedMap.set(uid, { casual: 0, sick: 0, earned: 0, personal: 0 });
    }
    usedMap.get(uid)[key] += lv.numberOfDays;
  }

  for (const user of createdUsers) {
    const usage = usedMap.get(user._id.toString());
    if (usage) {
      user.leaveBalances.casual.used = usage.casual;
      user.leaveBalances.sick.used = usage.sick;
      user.leaveBalances.earned.used = usage.earned;
      user.leaveBalances.personal.used = usage.personal;
      // eslint-disable-next-line no-await-in-loop
      await user.save();
    }
  }

  console.log(`[Seed] Successfully seeded ${createdUsers.length} users and ${sampleLeaves.length} leave records.`);
  console.log('[Seed] Demo Admin:    admin@company.com / Admin@123');
  console.log('[Seed] Demo Employee: employee@company.com / Employee@123');

  await mongoose.connection.close();
};

seedDatabase().catch(async (err) => {
  console.error('[Seed] Error:', err);
  await mongoose.connection.close();
  process.exit(1);
});
