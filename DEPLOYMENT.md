# Restaurant Multi-Terminal System — Unified Local & Vercel Guide

This repository is organized as a unified monorepo controlled from the root `Restaurant/` directory, containing **1 central Laravel Backend** and **6 Frontend Terminals**:

| # | Folder | Role | Local URL | Framework |
|---|--------|------|-----------|-----------|
| 0 | `backend` | Central Laravel 11 API & Terminal Controller | `http://127.0.0.1:8000` | Laravel 11 (PHP 8.2+) |
| 1 | `admin` | Admin Dashboard | `http://localhost:8080` | TanStack Start + Vite |
| 2 | `delivery` | Delivery Rider Terminal | `http://localhost:3002` | Next.js 16 |
| 3 | `Kitchen` | Kitchen Display System (KDS) | `http://localhost:3001` | Next.js 16 |
| 4 | `login` | Unified SSO Login Gateway | `http://localhost:3005` | Next.js 16 |
| 5 | `manager` | Store Manager Console | `http://localhost:3010` | Next.js 16 |
| 6 | `pos` | Cashier POS Terminal | `http://localhost:3000` | Next.js 16 |

---

## 1. Run Locally From the Main Project Folder (`Restaurant/`)

Start **all 6 terminals + 1 backend** in one command from the root folder:

```bash
# Single unified console with color-coded logs (cross-platform)
npm start

# Or launch 7 separate Windows Command Prompt windows
npm run dev:windows
```

Individual terminal commands from root:
- `npm run dev:backend`
- `npm run dev:admin`
- `npm run dev:delivery`
- `npm run dev:kitchen`
- `npm run dev:login`
- `npm run dev:manager`
- `npm run dev:pos`

Build & verify everything from root:
```bash
npm run build:all
```

---

## 2. Push to GitHub

A root `.gitignore` is configured so `node_modules`, `.next`, `.output`, `backend/vendor`, build caches, and `.env` secrets are automatically excluded.

```bash
git init
git add .
git commit -m "Unified multi-terminal restaurant system (1 backend + 6 terminals)"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

---

## 3. Deploy to Vercel (7 Projects from 1 GitHub Repo)

Import the **same GitHub repository** into Vercel **7 times**, setting the **Root Directory** for each project:

### Step A: Deploy `backend` First
- **Root Directory:** `backend`
- **Framework Preset:** Other (uses `backend/vercel.json` + `backend/api/index.php` via `vercel-php`)
- **Environment Variables:** Copy keys from `backend/.env.example` (`APP_KEY`, `DB_*` PostgreSQL/Supabase credentials, `ADMIN_URL`, `DELIVERY_URL`, `KITCHEN_URL`, `LOGIN_URL`, `MANAGER_URL`, `POS_URL`).
- Copy the deployed backend URL (e.g. `https://restaurant-backend.vercel.app`).

### Step B: Deploy the 6 Frontend Terminals
Create 6 Vercel projects from the same GitHub repository:

1. **`admin`**
   - Root Directory: `admin`
   - Build Command: `NITRO_PRESET=vercel npm run build` (auto-configured in `admin/vercel.json`)
   - Env Vars: `VITE_API_BASE_URL=https://<backend-url>/api`, plus `VITE_LOGIN_URL`, `VITE_POS_URL`, `VITE_KITCHEN_URL`, `VITE_MANAGER_URL`, `VITE_MANAGER_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`
2. **`delivery`**
   - Root Directory: `delivery` (Next.js)
   - Env Vars: `NEXT_PUBLIC_API_BASE_URL=https://<backend-url>/api`, `NEXT_PUBLIC_BACKEND_URL=https://<backend-url>`, `NEXT_PUBLIC_LOGIN_URL`, `NEXT_PUBLIC_POS_URL`, `NEXT_PUBLIC_SUPABASE_*`
3. **`Kitchen`** *(exact capitalization)*
   - Root Directory: `Kitchen` (Next.js)
   - Env Vars: `NEXT_PUBLIC_API_BASE_URL=https://<backend-url>/api`, `NEXT_PUBLIC_ADMIN_URL`, `NEXT_PUBLIC_LOGIN_URL`, `NEXT_PUBLIC_POS_URL`, `NEXT_PUBLIC_KDS_URL`, `NEXT_PUBLIC_MANAGER_URL`, `NEXT_PUBLIC_SUPABASE_*`
4. **`login`**
   - Root Directory: `login` (Next.js)
   - Env Vars: `NEXT_PUBLIC_BACKEND_URL=https://<backend-url>`, `BACKEND_LOGIN_API=https://<backend-url>/api/login`, `BACKEND_SETTINGS_API=https://<backend-url>/api/settings`, plus `NEXT_PUBLIC_ADMIN_URL`, `NEXT_PUBLIC_DELIVERY_URL`, `NEXT_PUBLIC_KDS_URL`, `NEXT_PUBLIC_MANAGER_URL`, `NEXT_PUBLIC_POS_URL`, `NEXT_PUBLIC_SUPABASE_*`
5. **`manager`**
   - Root Directory: `manager` (Next.js)
   - Env Vars: `NEXT_PUBLIC_BACKEND_URL=https://<backend-url>`, `NEXT_PUBLIC_API_BASE_URL=https://<backend-url>/api`, `NEXT_PUBLIC_BACKEND_API_URL=https://<backend-url>/api`, plus `NEXT_PUBLIC_ADMIN_URL`, `NEXT_PUBLIC_LOGIN_URL`, `NEXT_PUBLIC_POS_URL`, `NEXT_PUBLIC_KDS_URL`, `NEXT_PUBLIC_DELIVERY_URL`, `NEXT_PUBLIC_SUPABASE_*`
6. **`pos`**
   - Root Directory: `pos` (Next.js)
   - Env Vars: `NEXT_PUBLIC_BACKEND_URL=https://<backend-url>`, `LARAVEL_API_BASE_URL=https://<backend-url>/api`, `NEXT_PUBLIC_API_BASE_URL=/api`, `NEXT_PUBLIC_ADMIN_URL`, `NEXT_PUBLIC_LOGIN_URL`, `NEXT_PUBLIC_LOGIN_GATEWAY_URL`, `NEXT_PUBLIC_MANAGER_URL`, `NEXT_PUBLIC_SUPABASE_*`

### Step C: Finalize Cross-Terminal URLs
Once all 6 frontend URLs are issued by Vercel, update `ADMIN_URL`, `DELIVERY_URL`, `KITCHEN_URL`, `LOGIN_URL`, `MANAGER_URL`, `POS_URL`, and `CORS_ALLOWED_ORIGINS` on the `backend` Vercel project and redeploy.
