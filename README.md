# LeaveFlow — Leave Management System

A full-stack, corporate-grade **Leave Management System** built with the MERN stack (MongoDB, Express.js, React.js, Node.js). Designed for real-world HR operations with role-based access control, atomic leave balance management, overlap detection, analytics dashboards, supporting document uploads, and CSV reporting.

---

## 1. Project Overview

**LeaveFlow** replaces error-prone spreadsheets and email threads with a centralized, database-backed web platform where:
- **Employees** can inspect annual leave quotas, apply for leave with automatic day calculation and document attachments, track request statuses, view history, and cancel pending requests.
- **HR Administrators** can monitor organization-wide leave metrics, review and approve/reject requests with remarks, manage employee accounts and configurable leave allocations, authorize approved leave cancellations (with automatic balance restoration), and export annual balance reports.

## 2. Problem Statement

Manual leave tracking creates recurring operational issues:
- Inaccurate or out-of-sync leave balances across spreadsheets.
- Accidental double-deductions or approvals exceeding remaining entitlements.
- Overlapping or duplicate leave requests slipping through email threads.
- Lack of audit trail for rejection remarks and authorized cancellations.
- No centralized visibility into who is currently on leave or department utilization trends.

## 3. Project Objectives

1. Automate leave request submission, duration calculation, and balance tracking backed by MongoDB.
2. Enforce strict server-side business rules (no past dates, no overlapping/duplicate leaves, no exceeding balances, balance deducted only on approval).
3. Implement secure JWT authentication, bcrypt password hashing, and role-based access control (RBAC) across every API and route.
4. Provide intuitive, responsive dashboards with data visualizations (Recharts) for both Employees and Admins.
5. Prepare production-ready deployment configurations for Vercel (frontend), Render (backend), and MongoDB Atlas (database).

## 4. Features and Functionalities

### Employee Portal
- **Secure Login & Registration** with role selector, show/hide password toggle, and validation.
- **Personal Dashboard** with welcome banner, 6 KPI stat cards, leave balance progress bars, Recharts quota overview bar chart, and recent leave requests.
- **Apply Leave Module** supporting Casual, Sick, Earned, and Personal Leave with automatic inclusive day calculation, balance preview, optional supporting document upload (PDF/PNG/JPG/DOC/DOCX up to 5 MB), and full server-side validation.
- **My Leave History** with search, status filter (`Pending`, `Approved`, `Rejected`, `Cancelled`), leave type filter, sorting, detail modal, document download, and self-service cancellation for pending requests.
- **Leave Balance View** showing allocated, used, pending, remaining, and available days with progress bars and grouped chart.
- **Profile Management** displaying employment info and editable contact details (name, phone, designation).

### Admin Console
- **Executive Dashboard** featuring 6 KPI cards (Total Employees, Total Requests, Pending, Approved, Rejected, Employees On Leave Today), 6-month applications BarChart, leave status distribution PieChart/DonutChart, recent requests table, and employee leave overview.
- **Leave Request Management** with quick status tabs, search, employee filter, leave type filter, detail modal, approve confirmation dialog (atomic deduction), reject modal (mandatory remarks, zero deduction), and authorized cancellation of approved leaves (automatic balance restoration).
- **Employee Management** with search, department & status filters, add new employee modal, edit details & configurable per-employee leave allocations, account activation/deactivation, and individual balance detail modal.
- **Leave Reports** with year selector, KPI summary, monthly trend chart, department utilization chart, leave type breakdown, employee balance sheet, and one-click CSV export.

## 5. User Roles

| Capability | Employee | Admin |
|---|---|---|
| Login / Logout / View Own Profile | Yes | Yes |
| View Own Leave Balance & History | Yes | Yes |
| Apply for Leave & Upload Document | Yes | Yes |
| Cancel Own Pending Leave | Yes | Yes |
| Access Admin Dashboard & Reports | No (403 / Redirect) | Yes |
| View All Employees & Leave Requests | No (403) | Yes |
| Approve / Reject Leave Requests | No (403) | Yes |
| Cancel Approved Leave & Restore Balance | No (403) | Yes |
| Add / Edit / Deactivate Employees | No (403) | Yes |
| Configure Individual Leave Allocations | No (403) | Yes |

## 6. Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React.js 18, Vite 6, JavaScript (ES2022), Tailwind CSS 3, React Router DOM 6, Axios, Lucide React, Recharts |
| **Backend** | Node.js (v18+), Express.js 4, REST APIs, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, `helmet`, `cors`, `express-rate-limit`, `multer` 2, `morgan` |
| **Database** | MongoDB / MongoDB Atlas, Mongoose ODM 8 |
| **Deployment** | Vercel (Frontend), Render (Backend), MongoDB Atlas (Database), GitHub (Source Control) |

## 7. System Architecture

```text
┌───────────────────────────┐
│   React + Vite Frontend   │   Hosted on Vercel
│  (Tailwind, Recharts,     │   SPA routes + Axios JWT interceptor
│   React Router, Context)  │
└─────────────┬─────────────┘
              │  HTTPS / REST API (JSON & multipart/form-data)
              ▼
┌───────────────────────────┐
│   Node.js + Express API   │   Hosted on Render
│  Helmet • CORS • RateLimit│   JWT Auth & Role Middleware
│  Controllers • Services   │   Atomic Balance Deduction/Restoration
└─────────────┬─────────────┘
              │  Mongoose ODM (TLS)
              ▼
┌───────────────────────────┐
│   MongoDB / Atlas Cloud   │   Indexed Collections:
│   (Users & Leaves)        │   users, leaves
└───────────────────────────┘
```

## 8. Project Folder Structure

```text
Leave-Management-System/
├── backend/
│   ├── config/
│   │   ├── db.js                  # MongoDB connection setup
│   │   └── env.js                 # Environment variable validation & config
│   ├── controllers/
│   │   ├── adminController.js     # Dashboard, employees, leaves, reports
│   │   ├── authController.js      # Register, login, getMe
│   │   ├── employeeController.js  # Profile & leave balance endpoints
│   │   └── leaveController.js     # Apply, history, detail, doc download, cancel
│   ├── middleware/
│   │   ├── authMiddleware.js      # JWT verification & active account guard
│   │   ├── errorMiddleware.js     # Global error & 404 handlers
│   │   ├── roleMiddleware.js      # RBAC authorize(...roles) guard
│   │   ├── uploadMiddleware.js    # Multer 2 validation & safe storage
│   │   └── validateMiddleware.js  # express-validator & ObjectId checks
│   ├── models/
│   │   ├── Leave.js               # Leave request schema & indexes
│   │   └── User.js                # User schema, bcrypt hook & leaveBalances
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── employeeRoutes.js
│   │   └── leaveRoutes.js
│   ├── services/
│   │   ├── balanceService.js      # Summary computation & atomic deduct/restore
│   │   └── leaveService.js        # Overlap/duplicate check & regex escape
│   ├── utils/
│   │   ├── ApiError.js
│   │   ├── asyncHandler.js
│   │   ├── dateUtils.js           # UTC date normalization & day calculation
│   │   ├── seed.js                # Idempotent demo data seeder
│   │   └── tokenUtils.js          # JWT sign & verify helpers
│   ├── uploads/                   # Uploaded documents (gitignored)
│   ├── .env.example
│   ├── package.json
│   └── server.js                  # Express app entry point
├── frontend/
│   ├── src/
│   │   ├── components/            # Reusable modals, cards, badges, dialogs
│   │   ├── context/               # AuthContext, ToastContext
│   │   ├── hooks/                 # useAuth, useToast, useDebounce
│   │   ├── layouts/               # DashboardLayout (responsive sidebar + header)
│   │   ├── pages/                 # Auth, Employee & Admin pages
│   │   ├── services/              # Axios instance & API wrappers
│   │   ├── utils/                 # Constants, formatters, CSV export
│   │   ├── App.jsx                # Routing & protected route guards
│   │   ├── index.css              # Tailwind directives & utility classes
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vercel.json                # SPA rewrite rule for Vercel
│   └── vite.config.js
├── .gitignore
├── render.yaml                    # Render Blueprint for backend deployment
├── BRD.md                         # Business Requirements & Deployment Document
└── README.md
```

## 9. Database Design

### `User` Collection (`users`)
- `name` (String, required)
- `email` (String, unique, lowercase, indexed)
- `password` (String, bcrypt hashed, `select: false`)
- `employeeId` (String, unique, uppercase, indexed)
- `department` (String, required, indexed)
- `designation` (String, required)
- `phone` (String, optional)
- `joiningDate` (Date, required)
- `role` (`employee` | `admin`, default: `employee`)
- `isActive` (Boolean, default: `true`, indexed)
- `leaveBalances`: `{ casual: { allocated: 12, used: 0 }, sick: { allocated: 10, used: 0 }, earned: { allocated: 15, used: 0 }, personal: { allocated: 5, used: 0 } }`
- Timestamps: `createdAt`, `updatedAt`

### `Leave` Collection (`leaves`)
- `employeeId` (ObjectId ref `User`, indexed)
- `leaveType` (`Casual Leave` | `Sick Leave` | `Earned Leave` | `Personal Leave`)
- `startDate`, `endDate` (Date, normalized to UTC midnight)
- `numberOfDays` (Number, computed server-side inclusive calendar days)
- `reason` (String, 5–1000 chars)
- `supportingDocument` (`{ filename, originalName, mimeType, size }` | `null`)
- `status` (`Pending` | `Approved` | `Rejected` | `Cancelled`, default: `Pending`, indexed)
- `adminRemarks`, `cancellationReason` (String)
- `appliedAt`, `reviewedAt`, `cancelledAt` (Date)
- `reviewedBy`, `cancelledBy` (ObjectId ref `User`)
- Compound indexes on `{ employeeId, status, startDate, endDate }`, `{ status, appliedAt }`, `{ leaveType, status }`, `{ startDate, endDate }`.

## 10. API Documentation

Base URL (local): `http://localhost:5000/api`

### Health Check
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server and MongoDB connection health status |

### Authentication APIs
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new employee account (`role` forced to `employee`) |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT token (supports optional `role` portal check) |
| `GET` | `/api/auth/me` | Authenticated | Return current authenticated user & balance summary |

### Employee APIs
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/employees/profile` | Authenticated | Retrieve current user profile |
| `PUT` | `/api/employees/profile` | Authenticated | Update safe profile fields (`name`, `phone`, `designation`) |
| `GET` | `/api/employees/leave-balance` | Authenticated | Retrieve balance breakdown, request counts, and 5 recent leaves |

### Leave APIs
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/leaves/apply` | Authenticated | Submit new leave request (JSON or `multipart/form-data` with optional `supportingDocument`) |
| `GET` | `/api/leaves/my-leaves` | Authenticated | Get employee's own leave history (supports `status`, `leaveType`, `search`, `sortBy`, `sortOrder`) |
| `GET` | `/api/leaves/:id` | Owner / Admin | Get full details of a single leave request |
| `GET` | `/api/leaves/:id/document` | Owner / Admin | Securely download supporting document attachment |
| `PUT` | `/api/leaves/:id/cancel` | Owner | Cancel own `Pending` leave request |

### Admin APIs (`role: admin` required)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/admin/dashboard` | Admin | KPI stats, monthly bar chart, status pie chart, recent leaves & team overview |
| `GET` | `/api/admin/employees` | Admin | List all employees (`search`, `department`, `status`, `role` filters) |
| `GET` | `/api/admin/employees/:id` | Admin | Single employee details & recent leave requests |
| `POST` | `/api/admin/employees` | Admin | Create new employee/admin with configurable leave allocations |
| `PUT` | `/api/admin/employees/:id` | Admin | Update employee details & leave allocations |
| `PATCH` | `/api/admin/employees/:id/status` | Admin | Activate or deactivate an employee account |
| `GET` | `/api/admin/leaves` | Admin | List all leave applications (`status`, `leaveType`, `employeeId`, `department`, `search`) |
| `PATCH` | `/api/admin/leaves/:id/approve` | Admin | Approve pending leave & atomically deduct balance (prevents double approval) |
| `PATCH` | `/api/admin/leaves/:id/reject` | Admin | Reject pending leave with mandatory remarks (no balance deduction) |
| `PATCH` | `/api/admin/leaves/:id/cancel` | Admin | Authorized cancellation of approved/pending leave (restores balance if approved) |
| `GET` | `/api/admin/reports` | Admin | Annual analytics by month, department, leave type & employee balance sheet |

## 11. Prerequisites

- **Node.js** v18 or higher (tested on Node v26)
- **npm** v9 or higher
- **MongoDB** local server (v6/7/8) OR a **MongoDB Atlas** cluster URI
- **Git**

## 12. Local Setup Instructions

### 1. Clone the repository
```bash
git clone <YOUR_GITHUB_REPO_URL>
cd Leave-Management-System
```

### 2. Configure Backend Environment
```bash
cd backend
cp .env.example .env
```
Update `backend/.env`:
```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/leave_management_system
JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
MAX_FILE_SIZE_MB=5
```

### 3. Install Backend Dependencies & Seed Database
```bash
npm install
node utils/seed.js --reset
```
> Note: On Windows PowerShell where script execution policy blocks `npm.ps1`, use `npm.cmd`.

### 4. Start Backend Server
```bash
npm run dev
# or for production mode:
npm start
```
Backend API runs at `http://localhost:5000`. Verify via `http://localhost:5000/api/health`.

### 5. Configure & Start Frontend
Open a second terminal:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Ensure `frontend/.env` contains:
```env
VITE_API_URL=http://localhost:5000/api
```
Frontend runs at `http://localhost:5173`.

### 6. Build Frontend for Production
```bash
cd frontend
npm run build
```

## 13. Demo Login Credentials

Seeded by `backend/utils/seed.js` (also available via one-click fill buttons on the Login screen):

| Role | Email | Password |
|---|---|---|
| **Admin (HR Director)** | `admin@company.com` | `Admin@123` |
| **Employee (Senior SWE)** | `employee@company.com` | `Employee@123` |

Additional seeded team accounts (password `Employee@123`): `maya.krishnan@company.com`, `rohan.mehta@company.com`, `ananya.verma@company.com`, `kabir.nair@company.com`, and deactivated account `sneha.joshi@company.com` (for testing inactive login blocking).

## 14. Screenshots

Screenshots captured after live verification are saved under `docs/screenshots/` once generated. *(Note: Run the app locally or view the deployed URL to inspect interactive dashboards.)*

## 15. Deployment Details

Full step-by-step instructions are documented in [BRD.md](./BRD.md#17-deployment-architecture-and-instructions).

- **Frontend Platform:** Vercel (`frontend/` root directory, `vercel.json` included)
- **Backend Platform:** Render (`backend/` root directory, `render.yaml` Blueprint included)
- **Database Platform:** MongoDB Atlas
- **GitHub Repository:** *Not yet pushed — configure remote and push using the commands provided in the final handover.*
- **Live Frontend URL:** *Pending Vercel deployment*
- **Live Backend API URL:** *Pending Render deployment*

## 16. Future Enhancements

- Email notifications (Nodemailer / SendGrid) on leave submission, approval, and rejection.
- Half-day leave requests and configurable company holiday calendar / weekend exclusion.
- Multi-level manager → HR approval workflows.
- Cloud object storage (AWS S3 / Cloudinary) for persistent supporting documents across ephemeral container restarts.
- Automated unit & integration tests using Jest/Supertest and Playwright E2E CI pipeline.
