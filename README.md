# PulseLeave — Leave Management System

A full-stack **Leave Management System** built with React, Node.js, Express, and MongoDB Atlas. Employees can apply for leave, upload supporting documents, and track balances in real time. Administrators can review requests, approve or reject with remarks, manage employee accounts, and export reports.

## Live Deployment

| Service | URL |
|---|---|
| **Live Application (Frontend)** | https://pulseleave.vercel.app |
| **Backend API** | https://leave-management-system-2kzh.onrender.com |
| **API Health Check** | https://leave-management-system-2kzh.onrender.com/api/health |
| **GitHub Repository** | https://github.com/Sonalnm/leave-management-system |

## Features

### Employee
- Register and log in with JWT authentication.
- View dashboard summary (allocated, used, remaining, pending, approved, rejected).
- Apply for Casual, Sick, Earned, or Personal Leave with automatic day calculation and optional document upload (PDF, PNG, JPG, DOC, DOCX up to 5 MB).
- Server-side validation: blocks past dates, invalid date ranges, overlapping/duplicate requests, and requests exceeding available balance.
- View, search, filter, and sort personal leave history, and cancel pending requests.
- View and update contact details on the profile page.

### Admin
- Executive dashboard with KPI cards, monthly leave applications bar chart, and status distribution pie chart.
- Review all leave requests with status tabs, search, employee, and leave-type filters.
- Approve pending requests (atomic balance check and deduction; duplicate approvals blocked).
- Reject pending requests with mandatory remarks (no balance deduction).
- Cancel approved leaves with automatic balance restoration.
- Manage employees: view, search, filter by department/status, add, edit, configure leave allocations, and activate/deactivate accounts.
- View annual reports and export employee leave balances to CSV.

## Architecture

```text
React + Vite Frontend (Vercel)
        │  HTTPS / REST API (JSON & multipart/form-data)
        │  JWT Bearer Authentication
        ▼
Node.js + Express API (Render)
        │  Helmet • CORS • Rate Limit • RBAC Middleware
        │  Mongoose ODM (TLS)
        ▼
MongoDB Atlas (Cloud Database)
```

### Project Structure

```text
leave-management-system/
├── backend/
│   ├── config/        # Environment validation & MongoDB connection
│   ├── controllers/   # Auth, Employee, Leave, and Admin controllers
│   ├── middleware/    # JWT auth, RBAC, Multer upload, validation, errors
│   ├── models/        # Mongoose schemas (User, Leave)
│   ├── routes/        # Express REST routes
│   ├── services/      # Balance deduction/restoration & overlap checks
│   ├── utils/         # Date helpers, token utils, error wrapper, seeder
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable UI modals, cards, badges, dialogs
│   │   ├── context/     # AuthContext & ToastContext
│   │   ├── hooks/       # useAuth, useToast, useDebounce
│   │   ├── layouts/     # DashboardLayout (responsive sidebar & header)
│   │   ├── pages/       # Auth, Employee, and Admin pages
│   │   ├── services/    # Axios client & API modules
│   │   └── utils/       # Constants, formatters, CSV export
│   ├── .env.example
│   ├── vercel.json      # SPA routing rewrite rule
│   └── package.json
├── render.yaml          # Render Blueprint config
├── BRD.md               # Business Requirements & Deployment Document
└── README.md
```

## Tech Stack

- **Frontend:** React 18, Vite 6, JavaScript, Tailwind CSS 3, React Router DOM 6, Axios, Lucide React, Recharts
- **Backend:** Node.js (18+), Express 4, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, `helmet`, `cors`, `express-rate-limit`, `multer` 2
- **Database:** MongoDB Atlas, Mongoose 8
- **Hosting:** Vercel (Frontend), Render (Backend), MongoDB Atlas (Database), GitHub (Source Control)

## Local Setup Instructions

### Prerequisites
- Node.js v18+
- npm v9+
- MongoDB Atlas URI (or local MongoDB server)
- Git

### 1. Clone the repository
```bash
git clone https://github.com/Sonalnm/leave-management-system.git
cd leave-management-system
```

### 2. Configure and run the backend
```bash
cd backend
cp .env.example .env
npm install
# Optional: seed sample data into an empty database
node utils/seed.js
npm run dev
```
The API will start at `http://localhost:5000`. Verify via `http://localhost:5000/api/health`.

### 3. Configure and run the frontend
In a second terminal:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
The frontend will start at `http://localhost:5173`.

### 4. Production build
```bash
cd frontend
npm run build
```

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | Yes | `development` locally, `production` on Render |
| `PORT` | No | Server port (default: `5000`) |
| `MONGO_URI` | Yes | MongoDB connection string (Atlas SRV URI in production) |
| `JWT_SECRET` | Yes | Long random string used to sign JWT tokens |
| `JWT_EXPIRES_IN` | No | Token lifetime (default: `7d`) |
| `CORS_ORIGIN` | Yes | Allowed frontend origin(s), comma-separated (e.g., `https://pulseleave.vercel.app`) |
| `MAX_FILE_SIZE_MB` | No | Max upload size in MB (default: `5`) |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Yes | Backend API base URL ending in `/api` (e.g., `https://leave-management-system-2kzh.onrender.com/api`) |

## API Details

Base URL (production): `https://leave-management-system-2kzh.onrender.com/api`

Protected endpoints require header: `Authorization: Bearer <token>`.

### Health
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server and MongoDB connection status |

### Authentication
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new employee account |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile and leave balances |

### Employee
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/employees/profile` | Authenticated | Get authenticated user profile |
| `PUT` | `/api/employees/profile` | Authenticated | Update name, phone, and designation |
| `GET` | `/api/employees/leave-balance` | Authenticated | Get leave balance breakdown and recent requests |

### Leaves
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/leaves/apply` | Authenticated | Submit a leave request (JSON or `multipart/form-data`) |
| `GET` | `/api/leaves/my-leaves` | Authenticated | Get own leave history (supports `status`, `leaveType`, `search`, `sortBy`, `sortOrder`) |
| `GET` | `/api/leaves/:id` | Owner / Admin | Get details for a single leave request |
| `GET` | `/api/leaves/:id/document` | Owner / Admin | Download supporting document |
| `PUT` | `/api/leaves/:id/cancel` | Owner | Cancel own `Pending` leave request |

### Admin (`role: admin` required)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/admin/dashboard` | Admin | Dashboard stats, monthly trend, status distribution, recent leaves |
| `GET` | `/api/admin/employees` | Admin | List employees (`search`, `department`, `status`, `role` filters) |
| `GET` | `/api/admin/employees/:id` | Admin | Get single employee details and leave history |
| `POST` | `/api/admin/employees` | Admin | Create an employee account with leave allocations |
| `PUT` | `/api/admin/employees/:id` | Admin | Update employee details and leave allocations |
| `PATCH` | `/api/admin/employees/:id/status` | Admin | Activate or deactivate an employee account |
| `GET` | `/api/admin/leaves` | Admin | List all leave requests (`status`, `leaveType`, `employeeId`, `department`, `search`) |
| `PATCH` | `/api/admin/leaves/:id/approve` | Admin | Approve pending leave and atomically deduct balance |
| `PATCH` | `/api/admin/leaves/:id/reject` | Admin | Reject pending leave with mandatory remarks |
| `PATCH` | `/api/admin/leaves/:id/cancel` | Admin | Cancel approved/pending leave and restore balance if approved |
| `GET` | `/api/admin/reports` | Admin | Annual analytics by month, department, leave type, and balance sheet |
