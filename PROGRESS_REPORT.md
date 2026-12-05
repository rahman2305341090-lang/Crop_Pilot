# CropPilot — Full Project Progress Report

**Project:** CropPilot (SE331 Software Engineering Design Capstone — Daffodil International University)  
**Last Updated:** December 5, 2026  
**Tech Stack:** TanStack Start, React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Zod, Supabase Auth & PostgreSQL (with local/AI Studio mock fallback), Nitro (Node.js & Vercel presets), Vitest

---

## 1. Executive Summary

The repository currently implements **Phase 1 (Foundation, Authentication, Input Validation, Role-Based Access Control, and Admin Registration Analytics)** plus **Vercel & AI Studio deployment readiness**.

When compared against the capstone presentation (`CropPilot-Capstone_5f6611fd.pdf`), the **public landing experience, registration/login validation, role-based routing, and admin registration dashboard** are built and verified with automated tests. The **Phase 2/3 domain workflows** shown in the slides (Open-Meteo weather lookup, soil NPK/pH crop recommendations, ONNX leaf disease inference, farmer-to-officer case inbox, and admin activity log) are still **planned/pending** in this codebase and are marked as upcoming (`"Planned capability"` / `"soon"`).

---

## 2. Input Validation Audit (Implemented vs. Pending)

### Currently Implemented (`src/lib/auth-schemas.ts` & `src/routes/auth.tsx`)

Yes — strict client-side and schema-based **input validation IS implemented** using **Zod** for all existing user-input forms and route search parameters:

| Area                     | Validation Rules Implemented                                                                                                                                                            | Source File                                                              |
| :----------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------- |
| **Email**                | Trimmed, required, valid email format, max 255 characters                                                                                                                               | `src/lib/auth-schemas.ts`                                                |
| **Password**             | Min 8 chars, max 72 chars, requires lowercase, uppercase, and digit                                                                                                                     | `src/lib/auth-schemas.ts`                                                |
| **Login Form**           | Validates `email` (`emailSchema`) and non-empty `password`                                                                                                                              | `src/lib/auth-schemas.ts`                                                |
| **Registration Form**    | Restricts self-selected `role` to `"farmer" \| "officer"` (prevents `"admin"` self-signup); `fullName` (2–100 chars, Unicode letters/spaces/`. ' -`); `confirmPassword` match check     | `src/lib/auth-schemas.ts`                                                |
| **Role-Specific Fields** | Farmer requires `location` (2–100 chars); Extension Officer requires `organization` (2–120 chars) and `designation` (2–80 chars)                                                        | `src/lib/auth-schemas.ts`                                                |
| **Route Search Params**  | `/auth` validates `?mode=login \| register` via Zod                                                                                                                                     | `src/routes/auth.tsx`                                                    |
| **Accessible Error UX**  | Field-level error messages, `aria-invalid`, `aria-describedby`, and password visibility toggle                                                                                          | `src/routes/auth.tsx`                                                    |
| **Server Authorization** | `requireSupabaseAuth` validates `Authorization: Bearer <JWT>` format & token claims; `assertAdminAccess` enforces DB-stored `admin` role (`has_role` RPC) and projects only safe fields | `src/integrations/supabase/auth-middleware.ts`, `src/lib/admin-users.ts` |

### Not Yet Added (For Upcoming Capstone Features)

- **Soil & Climate Input Schema** (N, P, K, pH, temperature, humidity, expected rainfall ranges) — needed when the Crop Recommendation form is built.
- **Leaf Image Upload Validation** (MIME type check, max file size, crop type selection) — needed when real ONNX leaf scanning is added.
- **Farmer Question / Officer Reply Validation** (min/max text lengths, non-empty reply check) — needed when Case Sharing & Officer Inbox are added.

---

## 3. Feature Progress: Implemented vs. Capstone PDF Scope

### A. Completed in This Codebase

1. **Home / Landing Page (`src/routes/index.tsx`, `src/components/LeafScanPreview.tsx`)**
   - Hero section with bundled local WebP assets (`croppilot-fields.webp`, `croppilot-leaf.webp`), responsive header/navigation, workflow overview, and role entry cards.
   - Interactive **Leaf Lab concept preview** demonstrating the leaf scan flow in the browser without external API calls.
2. **Authentication & Role Management (`src/routes/auth.tsx`, `drizzle/migrations/0000_user_roles.sql`)**
   - Email/password registration and login with Farmer and Extension Officer role selection.
   - PostgreSQL `public.app_role` enum, `public.user_roles` table with Row Level Security (RLS), `has_role()` function, and `handle_new_user_role()` signup trigger preventing admin self-escalation.
   - Local/AI Studio mock auth & data fallback (`src/integrations/supabase/mock.ts`) for environments without Supabase keys, with fail-closed protection on Vercel.
3. **Role-Guarded Workspaces (`src/routes/_authenticated/*`, `src/components/AppShell.tsx`)**
   - `/dashboard` redirects authenticated users to `/farmer`, `/officer`, or `/admin` based on stored role; unauthenticated users redirect to `/auth`.
   - `/farmer` and `/officer` workspace shells display role-specific user details, summary stat cards, and navigation placeholders for upcoming modules.
4. **Admin Registration & Analytics Dashboard (`src/routes/_authenticated/admin.tsx`, `src/components/AdminOverview.tsx`, `src/lib/admin-users.functions.ts`, `src/lib/registration-summary.ts`)**
   - Protected TanStack Start server function (`getRegistrations`) reading safe user projections via `supabaseAdmin` only after verifying `admin` role.
   - Overview KPIs (total registrations, confirmed/pending emails, new today, 7-day Bangladesh-time activity bar breakdown, role distribution meters).
   - Searchable, filterable (by role & email confirmation status), sortable, paginated (20/page) table with a user details modal.
5. **Deployment & Runtime Readiness (`vite.config.ts`, `package.json`)**
   - Migrated from Bun to npm; configured port `3000` (`0.0.0.0`) for local/container hosting.
   - Configured conditional Nitro preset (`vercel` when `VERCEL` env var is present, `node-server` otherwise) and verified production builds for both targets.

### B. Planned / Pending Features (From Capstone PDF — Not Yet in Code)

| Capstone Feature (PDF Slides)                                                            | Current Status in Codebase                                                        |
| :--------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------- |
| **Weather Forecast (Open-Meteo)** — Slide 4                                              | Pending (not yet implemented)                                                     |
| **Soil & Climate Crop Recommendations (NPK, pH, Top 3 crops)** — Slide 4                 | Pending (`"Crop recommendation · soon"` in sidebar)                               |
| **ONNX Leaf Disease Screening (Rice, Potato, Tomato + <60% referral)** — Slides 5, 6, 12 | Pending (only illustrative concept preview exists on `/`)                         |
| **Farmer Case Sharing & History** — Slide 7                                              | Pending (`"Leaf check · soon"`, `"History · soon"` in sidebar)                    |
| **Officer Case Inbox & Reply Workflow** — Slide 8                                        | Pending (`"Farmer queries · soon"`, `"Knowledge review · soon"` in sidebar)       |
| **Admin Activity Log & SQLite Advisory Storage** — Slides 9, 10, 11                      | Pending (Admin currently tracks user registrations, not scan/query activity logs) |

---

## 4. Verification Status

| Check                      | Command                   | Status                                                                                               |
| :------------------------- | :------------------------ | :--------------------------------------------------------------------------------------------------- |
| **Unit & Routing Tests**   | `npm test` (`vitest run`) | Passed — 4 files, 20/20 tests (`auth-schemas`, `admin-users`, `registration-summary`, `app-routing`) |
| **TypeScript Typecheck**   | `npx tsc --noEmit`        | Passed — 0 errors                                                                                    |
| **Lint & Formatting**      | `npm run lint`            | Passed — 0 errors (6 pre-existing Fast Refresh warnings in shadcn/ui primitives)                     |
| **AI Studio / Node Build** | `npm run build`           | Passed (`.output/server/index.mjs`)                                                                  |
| **Vercel Build**           | `VERCEL=1 npm run build`  | Passed (`.vercel/output`)                                                                            |

---

## 5. Next Steps

1. **Production Deployment (Vercel + Supabase):** Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in Vercel (Node.js 22.x), execute `drizzle/migrations/0000_user_roles.sql` in Supabase, and configure Auth Redirect URLs.
2. **Phase 2 Implementation:** Build Farm Profile + Open-Meteo weather integration, Soil/Climate Crop Recommendation form (with Zod validation), and Farmer History storage.
3. **Phase 3 Implementation:** Integrate ONNX leaf classification (with image upload validation and <60% confidence officer referral), Officer Case Inbox/Reply workflow, and Admin Activity Log.
