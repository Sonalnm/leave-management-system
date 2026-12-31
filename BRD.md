# Business Requirements Document (BRD)
## PulseLeave — Leave Management System

## 1. Purpose & Problem Statement
PulseLeave replaces manual spreadsheet and email-based leave tracking with a centralized web application backed by MongoDB Atlas. It eliminates balance calculation errors, prevents overlapping or duplicate requests, enforces role-based access control, and gives administrators real-time visibility into team availability and leave utilization.

## 2. Scope & User Roles

| Role | Capabilities |
|---|---|
| **Employee** | Register/login, view personal dashboard and balances, apply for leave with optional supporting document, view/filter/sort personal leave history, cancel pending requests, and update own contact details. |
| **Admin** | View organization-wide dashboard analytics, approve/reject leave requests with remarks, cancel approved leaves (restoring balance), manage employee accounts and leave allocations, and export annual reports to CSV. |

## 3. Functional Requirements
- **Authentication & RBAC:** JWT login/registration, bcrypt password hashing, active-account verification, and strict admin route protection (`403` for unauthorized access).
- **Leave Application:** Supports Casual (12), Sick (10), Earned (15), and Personal (5) leave defaults (configurable per employee). Automatically calculates inclusive days and validates against past dates, invalid ranges, overlaps, duplicates, and insufficient balance.
- **Balance Management:** New requests start as `Pending` with zero deduction. Balances are deducted atomically only upon admin approval and restored upon authorized admin cancellation.
- **Admin Review:** Rejecting a request requires remarks (min 3 characters) and does not deduct balance. Duplicate approvals are blocked (`409`).
- **Employee Management & Reporting:** Full employee CRUD, account activation/deactivation, department/type analytics, and CSV export.

## 4. Non-Functional & Security Requirements
- Passwords hashed with `bcryptjs` and excluded from API responses (`select: false`).
- HTTP security headers via `helmet`, explicit `cors` allowlist, rate limiting on `/api/auth/*`, and `express-validator` input validation.
- Safe file uploads via `multer` (allowlisted MIME types/extensions, 5 MB limit, authenticated downloads).
- Responsive layout across desktop, tablet, and mobile viewports.

## 5. Deployment

### Hosting & Live URLs

| Component | Hosting Platform | URL |
|---|---|---|
| **Frontend** | Vercel (Vite React SPA) | https://pulseleave.vercel.app |
| **Backend API** | Render (Node.js Web Service) | https://leave-management-system-2kzh.onrender.com |
| **Health Check** | Render | https://leave-management-system-2kzh.onrender.com/api/health |
| **Database** | MongoDB Atlas (Cloud Cluster) | Managed via `MONGO_URI` |
| **Source Code** | GitHub | https://github.com/Sonalnm/leave-management-system |

### Deployment Approach
- **Frontend (Vercel):** Deployed directly from the `frontend/` root directory of the GitHub repository. `frontend/vercel.json` rewrites client routes to `index.html` for React Router SPA support.
- **Backend (Render):** Deployed directly from the `backend/` root directory (configured with `render.yaml`) with `/api/health` configured as the health check endpoint.
- **Database (MongoDB Atlas):** Cloud-hosted MongoDB accessed over TLS using an SRV connection string stored exclusively in Render environment variables.
- **CI/CD Updates:** Both Vercel and Render are connected to the `main` branch on GitHub and automatically rebuild and redeploy on every push.

### Required Services & Environment Variables

**Render (Backend):**
- `NODE_ENV=production`
- `MONGO_URI` — MongoDB Atlas SRV connection string
- `JWT_SECRET` — strong random signing secret
- `JWT_EXPIRES_IN=7d`
- `CORS_ORIGIN=https://pulseleave.vercel.app`
- `MAX_FILE_SIZE_MB=5`

**Vercel (Frontend):**
- `VITE_API_URL=https://leave-management-system-2kzh.onrender.com/api`

### Steps to Deploy Independently
1. **Database (MongoDB Atlas):** Create a cluster, add a database user under *Database Access*, allow Render outbound access (`0.0.0.0/0`) under *Network Access*, and copy the Node.js SRV connection string with `/leave_management_system` as the database name.
2. **Backend (Render):** Create a *Web Service* (or *Blueprint* using `render.yaml`) from the GitHub repo with Root Directory `backend`, Build Command `npm install`, Start Command `npm start`, Health Check Path `/api/health`, and add the required backend environment variables.
3. **Frontend (Vercel):** Import the GitHub repo as a *Vite* project with Root Directory `frontend`, Build Command `npm run build`, Output Directory `dist`, and set `VITE_API_URL` to the Render API URL ending with `/api`.
4. **Verify:** Confirm `GET /api/health` returns `"database": "connected"`, confirm `CORS_ORIGIN` on Render matches the exact Vercel URL (no trailing slash), and verify Employee/Admin login and leave approval flows on the live app.

### Steps to Update the Deployment
```bash
git add .
git commit -m "describe your change"
git push origin main
```
Pushing to `main` automatically triggers updated builds on both Vercel and Render.
