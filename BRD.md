# Business Requirements Document (BRD)
## PulseLeave — Full Stack Leave Management System

**Document Version:** 1.0  
**Last Updated:** December 2026  
**Prepared For:** Technical Assessment Submission  

---

## 1. Introduction

This Business Requirements Document (BRD) defines the functional, non-functional, technical, security, and deployment requirements for **PulseLeave**, a full-stack web-based **Leave Management System** designed to modernize employee leave tracking, approval workflows, and HR analytics.

## 2. Project Purpose

The purpose of PulseLeave is to replace manual, spreadsheet-driven leave tracking with a secure, automated, and auditable web application built on modern cloud-ready technologies (React.js, Node.js, Express.js, and MongoDB).

## 3. Problem Statement

Organizations relying on manual emails and spreadsheets for leave management commonly face:
- **Balance discrepancies** caused by manual arithmetic or forgotten deductions.
- **Overlapping or duplicate requests** that bypass review.
- **Delayed visibility** into team availability and who is currently on leave.
- **Weak access control** and no audit trail for approvals, rejections, or cancellations.
- **Time-consuming HR reporting** at quarter- and year-end.

## 4. Project Scope

### In Scope
- JWT-based authentication with bcrypt password hashing and role-based access control (Employee & Admin).
- Employee dashboard, leave application with optional supporting document upload, leave history, leave balance tracking, and profile management.
- Admin dashboard with analytics charts, leave request review (approve/reject/remarks/authorized cancellation), employee account lifecycle management (add/edit/activate/deactivate/allocate balances), and CSV-exportable annual reports.
- Full REST API layer backed by MongoDB with Mongoose schema validation and indexing.
- Responsive UI across desktop, tablet, and mobile viewports.
- Deployment architecture and configuration for GitHub, Vercel, Render, and MongoDB Atlas.

### Out of Scope (Phase 1)
- Automated payroll deduction integration.
- Third-party SSO (SAML / OAuth2) and SMS/Email dispatch services.
- Multi-tier department manager approval chains (handled by Admin role in Phase 1).
- Public holiday / shift-pattern calendar rules (calendar days used consistently in Phase 1).

## 5. Business Objectives

1. **Eliminate balance errors** through server-side calculation and atomic deduction/restoration.
2. **Prevent scheduling conflicts** by automatically rejecting overlapping, duplicate, or past-dated leave applications.
3. **Accelerate HR review** by centralizing pending requests, employee details, and remarks in one table.
4. **Strengthen security & governance** via RBAC, protected routes, strict input validation, and active-account verification.
5. **Enable data-driven HR decisions** with visual charts and downloadable CSV balance sheets.

## 6. Stakeholders

| Stakeholder | Interest / Responsibility |
|---|---|
| **Employees** | Submit leaves easily, view accurate remaining balances, track request status, cancel pending leaves. |
| **HR Administrators** | Manage employee accounts, configure annual allocations, approve/reject requests with remarks, oversee team availability and reports. |
| **Department Leads / Management** | Monitor monthly leave trends, approval rates, and department utilization. |
| **Engineering / Assessment Reviewers** | Evaluate architecture, code quality, API security, database integrity, UI/UX polish, and deployment readiness. |

## 7. User Roles

- **Employee (`role: "employee"`):** Access restricted strictly to personal dashboard, leave application, personal leave history, personal leave balances, and personal profile. Cannot view other employees' records or perform any admin operations.
- **Administrator (`role: "admin"`):** Full access to Admin Dashboard, all employee accounts, leave request approval/rejection/authorized cancellation, configurable leave allocations, and organization-wide reports.

## 8. Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | Users must authenticate using email and password with role portal validation. | High |
| FR-02 | New employees can self-register (`role` strictly forced to `employee`). | Medium |
| FR-03 | Deactivated users (`isActive: false`) must be blocked from logging in and using existing tokens. | High |
| FR-04 | Employees can view KPI cards, balance progress bars, chart, and recent leaves on their dashboard. | High |
| FR-05 | Employees can apply for Casual, Sick, Earned, or Personal Leave with optional file upload. | High |
| FR-06 | Number of leave days must be automatically calculated (inclusive calendar days) on both client and server. | High |
| FR-07 | System must reject past start dates, end dates earlier than start date, and insufficient balances. | High |
| FR-08 | System must block duplicate and overlapping `Pending` or `Approved` leave requests. | High |
| FR-09 | Newly created leave requests must always start in `Pending` status with zero balance deduction. | High |
| FR-10 | Employees can search, filter, sort, view details, download attachments, and cancel their own `Pending` requests. | High |
| FR-11 | Admin Dashboard must display KPIs, monthly BarChart, status distribution PieChart, recent requests, and employee overview. | High |
| FR-12 | Admins can approve pending requests (atomic balance verification & deduction, preventing duplicate approval). | High |
| FR-13 | Admins can reject pending requests with mandatory remarks (no balance deduction). | High |
| FR-14 | Admins can perform authorized cancellation of approved requests, automatically restoring used balance. | High |
| FR-15 | Admins can create, edit, search, filter, configure leave allocations for, and activate/deactivate employees. | High |
| FR-16 | Admins can generate yearly reports by month, department, and leave type, and export employee balances as CSV. | Medium |

## 9. Non-Functional Requirements

- **Performance:** Indexed MongoDB queries, debounced frontend search inputs (300 ms), and lean read projections for fast response times.
- **Usability & Accessibility:** Clear status color coding (Yellow = Pending, Green = Approved, Red = Rejected, Slate = Cancelled), loading states, empty states, confirmation dialogs, toast feedback, and responsive sidebar navigation.
- **Reliability & Consistency:** Atomic conditional updates prevent race conditions, duplicate approvals, or negative leave balances.
- **Maintainability:** Layered MVC + Service architecture on the backend; modular hooks, context, services, and reusable components on the frontend.
- **Portability:** Environment-driven configuration with zero hardcoded credentials; ready for Vercel, Render, and MongoDB Atlas.

## 10. Business Rules

1. **Default Annual Allocations** (configurable per employee by Admin):
   - Casual Leave: **12 days**
   - Sick Leave: **10 days**
   - Earned Leave: **15 days**
   - Personal Leave: **5 days**
2. **Balance Deduction Rule:** Leave balance is deducted **only** when an administrator approves a request. Pending, Rejected, and Cancelled requests never deduct balance.
3. **Balance Restoration Rule:** When an `Approved` leave is cancelled by an authorized Administrator, the exact `numberOfDays` is atomically restored to the employee's balance (clamped at 0 minimum).
4. **Allocation Floor Rule:** Admins cannot reduce an employee's leave allocation below the number of days already used in that category.
5. **Date & Overlap Rule:** Start date cannot be earlier than today; end date cannot be earlier than start date; no two `Pending`/`Approved` leaves for the same employee may share any overlapping date.
6. **Self-Protection Rule:** Administrators cannot deactivate or remove admin privileges from their own account.
7. **Rejection Remarks Rule:** Rejecting a leave request requires explanatory remarks (minimum 3 characters).
8. **Duplicate Approval Prevention:** Once a request leaves `Pending` status, subsequent approve/reject calls return HTTP `409 Conflict` / `400 Bad Request` without modifying balances.

## 11. User Workflows

### Employee Leave Application Workflow
1. Employee logs in via the **Employee** tab on `/login`.
2. Dashboard displays remaining balances and recent requests.
3. Employee opens **Apply Leave**, chooses leave type, dates, reason, and optional supporting document.
4. Client validates inputs and displays auto-calculated duration and balance warnings.
5. Backend re-validates dates, overlaps, duplicates, and available balance (including pending days), then saves the request as `Pending`.
6. Employee monitors status in **My Leave History** and may cancel while still `Pending`.

### Admin Review & Approval Workflow
1. Admin logs in via the **Admin** tab on `/login`.
2. Admin Dashboard highlights pending request count and employees currently on leave.
3. Admin opens **Leave Requests**, filters by `Pending`, inspects details/attachment.
4. **Approve:** Admin confirms → backend atomically transitions status to `Approved` and deducts balance.
5. **Reject:** Admin enters remarks → backend transitions status to `Rejected` without deducting balance.
6. **Authorized Cancel:** For an approved leave requiring cancellation, Admin cancels → backend sets status to `Cancelled` and restores the deducted balance.

## 12. System Requirements

- **Runtime:** Node.js ≥ 18.0.0
- **Browser Support:** Latest Chrome, Edge, Firefox, Safari (desktop & mobile)
- **Database:** MongoDB 6.0+ or MongoDB Atlas M0+ cluster
- **Memory / Disk:** Minimum 512 MB RAM for Node.js backend service (Render free/starter tier compatible)

## 13. Database Requirements

- Two primary collections: `users` and `leaves`.
- Mongoose schema validation enforces required fields, enums, length bounds, non-negative balances, and email format.
- Unique indexes on `users.email` and `users.employeeId`.
- Performance indexes on `leaves.employeeId`, `leaves.status`, compound `{ employeeId, status, startDate, endDate }`, `{ status, appliedAt }`, `{ startDate, endDate }`.
- Passwords hashed via `bcryptjs` pre-save hook and excluded from queries by default (`select: false`).

## 14. Security Requirements

- **Password Security:** Salted bcrypt hashing (10 rounds).
- **Authentication:** Signed JWT bearer tokens with configurable expiry (`JWT_EXPIRES_IN`).
- **Authorization:** Server-side `protect` and `authorize('admin')` middleware; every employee endpoint scoped to `req.user._id`.
- **Deactivation Enforcement:** `authMiddleware` checks live `user.isActive` flag on every API request.
- **HTTP Hardening:** `helmet` security headers, strict `cors` allowlist, JSON payload limits (1 MB), and `express-rate-limit` on `/api/auth/*`.
- **Input Validation & Sanitization:** `express-validator` rules, MongoDB `ObjectId` format checks, and regex escaping on search queries.
- **File Upload Safety:** `multer` 2 extension & MIME allowlist, 5 MB limit, randomized server filenames, path traversal protection, and authenticated `/api/leaves/:id/document` downloads.
- **Secret Management:** Zero secrets hardcoded or committed; `.env` excluded via `.gitignore`.

## 15. Assumptions and Constraints

- All leave durations are measured in inclusive calendar days (UTC-normalized to prevent timezone drift).
- Single-company deployment with one HR Admin role tier.
- On Render free tier, local disk uploads (`backend/uploads/`) are ephemeral across redeploys; production workloads requiring long-term attachment persistence should attach a persistent disk or switch to S3/Cloudinary.
- Render free-tier web services may sleep after inactivity (~15 minutes), causing a brief cold-start delay on the first request.

## 16. Acceptance Criteria

- [x] Employee and Admin can log in securely using role-based authentication.
- [x] Invalid logins, role portal mismatches, and deactivated accounts are rejected with clear error messages.
- [x] Employees cannot access `/admin/*` pages or `/api/admin/*` endpoints.
- [x] Leave application rejects past dates, end < start, overlapping/duplicate dates, and insufficient balance.
- [x] Pending and rejected leaves do not deduct leave balance.
- [x] Admin approval deducts exact days once and prevents duplicate approvals.
- [x] Admin rejection saves mandatory remarks and preserves balance.
- [x] Authorized cancellation of an approved leave restores employee balance.
- [x] Employee management CRUD and activation/deactivation work end-to-end with MongoDB.
- [x] Responsive UI renders cleanly across desktop and mobile without broken links or console errors.
- [ ] Live cloud deployment verified on Vercel, Render, and MongoDB Atlas (requires user cloud account credentials).

---

## 17. Deployment Architecture and Instructions

> **Status Note:** This workspace does not have authenticated GitHub, Vercel, Render, or MongoDB Atlas CLI/account sessions connected. Therefore, **no fake live URLs are listed below**. Follow the verified step-by-step instructions to deploy using the pre-configured `render.yaml`, `frontend/vercel.json`, and `.env.example` files included in this repository.

### Hosting Stack

| Component | Platform | Purpose |
|---|---|---|
| **Frontend** | **Vercel** | Global CDN hosting for React + Vite SPA (`frontend/`) with automatic HTTPS and SPA rewrites |
| **Backend** | **Render** | Managed Node.js Web Service (`backend/`) running Express REST API with `/api/health` checks |
| **Database** | **MongoDB Atlas** | Managed cloud MongoDB cluster with TLS and automated backups |
| **Source Code** | **GitHub** | Repository `leave-management-system` powering CI/CD auto-deploys on push |

### Deployment Architecture

```text
User Browser
    │
    ├──► Vercel CDN (React SPA: https://<your-app>.vercel.app)
    │         │  VITE_API_URL = https://<your-api>.onrender.com/api
    │         ▼
    └──► Render Web Service (Express API: https://<your-api>.onrender.com)
              │  CORS_ORIGIN = https://<your-app>.vercel.app
              │  MONGO_URI   = mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/leave_management_system
              ▼
         MongoDB Atlas Cloud Cluster
```

### Required Environment Variables

**Backend (Render Environment):**
| Variable | Example / Description |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | `5000` (Render sets automatically) |
| `MONGO_URI` | `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/leave_management_system?retryWrites=true&w=majority` |
| `JWT_SECRET` | Cryptographically secure random string (64+ hex chars; auto-generated by `render.yaml`) |
| `JWT_EXPIRES_IN` | `7d` |
| `CORS_ORIGIN` | `https://<your-frontend>.vercel.app` (comma-separate if adding custom domains) |
| `MAX_FILE_SIZE_MB` | `5` |

**Frontend (Vercel Environment):**
| Variable | Example / Description |
|---|---|
| `VITE_API_URL` | `https://<your-backend>.onrender.com/api` |

### Step 1: Configure MongoDB Atlas (Database)
1. Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas) and create a free **M0** cluster.
2. Under **Database Access**, create a database user with read/write privileges and store the password securely.
3. Under **Network Access**, add IP `0.0.0.0/0` (required for Render dynamic outbound IPs) or your specific Render egress IPs.
4. Click **Connect → Drivers → Node.js** and copy the SRV connection string. Replace `<password>` and append `/leave_management_system`.

### Step 2: Push Source Code to GitHub
1. Create a new repository named **`leave-management-system`** on GitHub (empty, without README).
2. From the local project root run:
   ```bash
   git remote add origin https://github.com/<your-username>/leave-management-system.git
   git branch -M main
   git push -u origin main
   ```
3. Confirm `.env` and `node_modules/` are **not** present in the GitHub repository.

### Step 3: Deploy Backend on Render
1. Sign in to [Render](https://render.com) → **New + → Web Service** (or **Blueprint** to use the included `render.yaml`).
2. Connect the `leave-management-system` GitHub repository.
3. Configure service settings:
   - **Name:** `leave-management-api`
   - **Root Directory:** `backend`
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Add all required backend environment variables (`NODE_ENV`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `MAX_FILE_SIZE_MB`).
5. Click **Create Web Service** and wait for status **Live**.
6. Seed initial demo data once via the Render Shell (or locally pointing `MONGO_URI` at Atlas):
   ```bash
   node utils/seed.js
   ```
7. Copy your live backend URL (e.g., `https://leave-management-api.onrender.com`).

### Step 4: Deploy Frontend on Vercel
1. Sign in to [Vercel](https://vercel.com) → **Add New → Project**.
2. Import the `leave-management-system` GitHub repository.
3. Configure project settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add environment variable:
   - `VITE_API_URL` = `https://<your-backend>.onrender.com/api`
5. Click **Deploy**. (`frontend/vercel.json` ensures React Router client routes rewrite cleanly to `/index.html`.)
6. Copy your live frontend URL (e.g., `https://leave-management-system.vercel.app`).

### Step 5: Configure CORS & Verify Production
1. Return to Render → `leave-management-api` → **Environment**.
2. Set `CORS_ORIGIN` to your exact Vercel URL (without trailing slash), e.g. `https://leave-management-system.vercel.app`.
3. Trigger a redeploy if Render does not automatically restart.
4. **Verification Checklist:**
   - Open `https://<your-backend>.onrender.com/api/health` → confirm `{ "status": "ok", "database": "connected" }`.
   - Open your Vercel URL → verify Login screen loads without console or CORS errors.
   - Sign in as **Employee** (`employee@company.com` / `Employee@123`) → verify dashboard, apply leave, leave history, balance, and logout.
   - Sign in as **Admin** (`admin@company.com` / `Admin@123`) → verify dashboard charts, approve/reject, employee management, and reports.
   - Refresh nested routes (e.g., `/admin/leaves`) → verify no 404 errors (SPA rewrite working).

### Deploying Future Updates
Both Vercel and Render support continuous deployment from GitHub:
```bash
git add .
git commit -m "feat: describe your change"
git push origin main
```
Vercel automatically rebuilds and publishes `frontend/`, and Render automatically rebuilds and restarts `backend/` on every push to `main`.

### Live URLs
- **GitHub Repository URL:** *To be added after pushing to GitHub*
- **Live Frontend Application URL (Vercel):** *To be added after Vercel deployment*
- **Live Backend API URL (Render):** *To be added after Render deployment*
