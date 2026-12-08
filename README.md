# ProgressFit – An Adaptive Workout Tracking and Progressive Overload Analysis System

ProgressFit is a full-stack web application built with React, TypeScript, Tailwind CSS, and Supabase (PostgreSQL + Auth + Row Level Security) for structured strength-training logging, workout template management, historical performance review, and rule-based progressive overload guidance.

---

## 1. Overview

Consistent strength progression depends on applying **progressive overload**—gradually increasing weight, repetitions, or training volume over time—while tracking actual completed performance. ProgressFit combines live workout session logging with a deterministic, exercise-specific double-progression engine and historical analytics so lifters can make data-backed adjustments on every set without relying on spreadsheets or guesswork.

---

## 2. Problem Statement

Many casual and intermediate lifters struggle to maintain consistent progress because:

- **Fragmented tracking:** Notes apps and spreadsheets make it tedious to look up what weight and reps were completed for a specific exercise across different workout routines.
- **Lack of set-level progression guidance:** Knowing whether to add weight, add a rep, or consolidate a previous performance requires checking past logs against target rep ranges for each set.
- **Noisy analytics:** Mixing incomplete sets, abandoned workouts, or planned template targets with actual completed sets distorts progress trends and personal records.
- **Rigid exercise catalogs:** Lifters often need both standard compound/isolation movements and custom exercises tailored to their gym equipment.

---

## 3. Proposed Solution

ProgressFit addresses these gaps with an integrated, user-isolated training platform:

- **Structured Workout Logging:** Track active sessions in real time with per-set weight, reps, set types (`normal`, `warmup`, `drop`, `failure`), completion toggles, and session duration.
- **Rule-Based Adaptive Progression:** Automatically queries each exercise's most recent completed performance by `exercise_id` and generates set-by-set weight and repetition suggestions using double-progression rules.
- **Clean Historical Analytics:** Computes charts, summary statistics, trend status, and all-time personal records strictly from completed workouts and completed sets.
- **Secure Multi-User Persistence:** Uses Supabase Authentication and PostgreSQL Row Level Security (RLS) so each user's templates, custom exercises, workouts, and sets remain isolated.

---

## 4. Key Features

### Workout Tracking and Set Management
- Start a workout from a saved template or create a quick free-form session.
- Resume active `in_progress` sessions, add/remove exercises mid-workout, and log sets with weight, reps, and set types (`normal`, `warmup`, `drop`, `failure`).
- Mark individual sets complete, delete sets, and either finish (saving duration and redirecting to a post-workout summary) or abandon a session.
- View previous session performance inline on each exercise card with relative date formatting.

### Custom and Predefined Exercises
- Seeded library of **58 starter exercises** across major muscle groups and equipment types.
- Search and filter exercises by name, muscle group, equipment, and ownership (standard vs. custom).
- Create, edit, and delete user-owned custom exercises (with foreign-key protection preventing deletion of exercises referenced by existing templates or workouts).

### Workout Templates
- Create, edit, duplicate, and delete reusable workout templates.
- Configure ordered exercises per template with target set counts and locked rep ranges (`4–6`, `6–8`, `8–12`, `10–15`, `12–15`).
- Launch workouts directly from templates on the Workouts page or Home dashboard.

### Workout History
- Browse past sessions (`completed`, `in_progress`, `abandoned`) sorted newest first, with aggregate stats (total workouts, completed count, total volume, total duration).
- Filter history by workout status, date range (`All Time`, `Past 7 Days`, `Past 30 Days`, `Past 90 Days`, `Custom Range`), or search by workout name and performed exercise names.
- Inspect full session breakdowns on the Workout Detail page and open an Exercise Performance History modal for any exercise across all workouts.

### Exercise-Specific Adaptive Progressive Overload Suggestions
- Displays per-set suggested weight and rep placeholders alongside strategy badges (**Increase Weight**, **Push Reps**, **Consolidate**, or **First Time**) during active workouts.
- Matches historical performance strictly by `exercise_id` across all completed workouts, regardless of template name.

### Training Analytics, Progress Graphs, and Personal Records
- Interactive exercise progress view with **Weight**, **Reps**, **Volume** (`weight × reps`), and **Estimated 1RM** (Epley formula: `weight × (1 + reps / 30)`) metrics.
- Filter analytics by workout count (`Last 3`, `Last 5`, `Last 8`) or time window (`Last 2 weeks`, `Last 4 weeks`, `Last 3 months`, `All time`).
- Displays trend status (`Improving`, `Maintaining`, `Declining`, `Not enough data`), first vs. latest performance comparisons, and all-time Personal Records (`Max Weight`, `Max Reps`, `Max Set Volume`, `Estimated 1RM`).

### Profile and Settings
- Automatic profile provisioning on user signup via a PostgreSQL trigger on `auth.users`.
- View and edit display name, inspect account UID (with one-click copy), view authentication method and join date, and sign out with confirmation.

---

## 5. How the Adaptive Progression System Works

ProgressFit's progressive overload engine (`src/features/workouts/progressionService.ts`) uses **custom deterministic rule-based logic and historical workout data**—it does **not** use machine learning or AI models.

1. **Historical Lookup:** When an active workout loads, `fetchPreviousPerformanceBatch` queries the user's most recent `completed` workout containing completed sets for each `exercise_id`.
2. **Increment Selection:** `getWeightIncrement` determines the weight step:
   - Uses an explicit positive `progression_increment` if provided.
   - Uses **2.5 lbs** for isolation and smaller muscle groups (`Biceps`, `Triceps`, `Shoulders`, `Forearms`, `Calves`, `Abs`, `Core`, or exercises such as lateral raises, curls, tricep extensions, face pulls, calf raises, and dumbbell shoulder/arm movements).
   - Uses **5 lbs** for compound and larger movements.
3. **Set-Independent Double Progression:** Each set is evaluated independently against the exercise's target rep range `[repMin, repMax]` (defaulting to `8–12`):
   - **Increase Weight (`increase`):** If `previousReps >= repMax`, suggest `previousWeight + increment` (rounded to the nearest increment) and reset target reps to `repMin` (e.g., `30 lbs × 12` → `35 lbs × 8`).
   - **Push Reps (`maintain`):** If `repMin <= previousReps < repMax`, maintain `previousWeight` and suggest `previousReps + 1` (e.g., `30 lbs × 9` → `30 lbs × 10`).
   - **Consolidate (`recovery`):** If `previousReps < repMin`, maintain `previousWeight` and `previousReps` to rebuild within the target range.
   - **Additional Sets:** If the user adds a set beyond the previous session's set count, it adopts the last completed set's weight at `repMin` (`maintain`).
   - **First-Time Exercise (`first_time`):** When no prior completed performance exists, suggestions remain `null`—the system never invents a starting weight or rep count.

---

## 6. Technology Stack

| Layer | Technology |
| --- | --- |
| **Frontend Framework** | React 19 (`^19.2.8`), TypeScript (`~6.0.2`) |
| **Routing** | React Router DOM (`^7.18.4`) |
| **Styling & Icons** | Tailwind CSS v4 (`^4.3.3`), Lucide React (`^1.47.0`) |
| **Build Tooling** | Vite (`^8.3.0`), `@vitejs/plugin-react` (`^6.1.1`) |
| **Linting** | Oxlint (`^1.81.0`) |
| **Backend & Database** | Supabase (`@supabase/supabase-js` `^2.117.1`), PostgreSQL with Row Level Security (RLS), Supabase Auth |

---

## 7. System Architecture

ProgressFit follows a **client-side Single Page Application (SPA) + Backend-as-a-Service (Supabase)** architecture:

```text
+-------------------------------------------------------------------+
|                   React 19 + TypeScript SPA (Vite)                |
|                                                                   |
|  Pages & UI Components                                            |
|    HomePage | WorkoutsPage | ActiveWorkoutPage | HistoryPage      |
|    ProgressPage | ExercisesPage | TemplateBuilderPage | Profile   |
|                                                                   |
|  Feature Services & Domain Logic                                  |
|    auth | dashboard | exercises | workouts | progressionService   |
|    progress (analytics & Epley 1RM) | profile                     |
+---------------------------------+---------------------------------+
                                  |
                                  | @supabase/supabase-js (HTTPS / JWT)
                                  v
+-------------------------------------------------------------------+
|                        Supabase Platform                          |
|                                                                   |
|  Supabase Auth (auth.users)                                       |
|    - Email/password sign up, sign in, session persistence         |
|    - Trigger: on_auth_user_created -> public.handle_new_user()    |
|                                                                   |
|  PostgreSQL + Row Level Security (RLS)                            |
|    - users, exercises, workout_templates, template_exercises,     |
|      workouts, workout_exercises, sets                            |
|    - Policies enforce auth.uid() isolation per user               |
+-------------------------------------------------------------------+
```

---

## 8. Project Folder Structure

```text
progressfit/
├── database/
│   └── migrations/
│       ├── 001_core_schema.sql          # 7 core tables, foreign keys, indexes, RLS policies
│       ├── 002_auth_profile_trigger.sql # Auto-creates public.users row on auth signup
│       ├── 003_exercise_library.sql     # Seeds 58 starter exercises + table grants
│       ├── 004_workout_templates.sql    # Template tables grants, indexes, RLS checks
│       ├── 005_workout_sessions.sql     # Workout & set session grants, indexes, constraints
│       └── 006_user_profile_grants.sql  # Authenticated user profile privileges & RLS check
├── public/                              # Static public assets
├── src/
│   ├── assets/                          # Local image/SVG assets
│   ├── components/
│   │   └── layout/                      # AppLayout, Navbar
│   ├── config/
│   │   └── env.ts                       # Typed Vite environment variable loader
│   ├── features/
│   │   ├── auth/                        # AuthContext, AuthProvider, ProtectedRoute, PublicRoute
│   │   ├── dashboard/                   # Dashboard service, weekly stats, recent PRs & cards
│   │   ├── exercises/                   # Exercise CRUD service, filters, form & delete modals
│   │   ├── history/                     # History feature exports
│   │   ├── profile/                     # Profile service, edit form, account & sign-out cards
│   │   ├── progress/                    # Progress analytics, SVG line chart, PRs & stats cards
│   │   └── workouts/                    # Workout, template & progression services + components
│   ├── lib/
│   │   └── supabase.ts                  # Configured Supabase client & placeholder guard
│   ├── pages/                           # Route-level page components
│   ├── routes/
│   │   └── AppRoutes.tsx                # Public and protected route definitions
│   ├── types/                           # Shared TypeScript types
│   ├── App.tsx                          # Root router and AuthProvider wrapper
│   ├── index.css                        # Tailwind CSS v4 entry stylesheet
│   └── main.tsx                         # Application DOM entry point
├── .env.example                         # Environment variable template
├── .oxlintrc.json                       # Oxlint configuration
├── index.html                           # HTML entry template
├── package.json                         # Dependencies and npm scripts
├── tsconfig.json                        # TypeScript project references
├── tsconfig.app.json                    # App TypeScript compiler options
├── tsconfig.node.json                   # Node/Vite TypeScript compiler options
└── vite.config.ts                       # Vite + React + Tailwind CSS configuration
```

---

## 9. Prerequisites

- **Node.js** (v20.19+ or v22.12+)
- **npm** (included with Node.js)
- A **Supabase** project (free tier works) for authentication and PostgreSQL persistence

---

## 10. Installation and Setup Instructions

1. **Clone the repository:**

   ```bash
   git clone https://github.com/rithvikbandari22/Progress_Fit.git
   cd progressfit
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Configure environment variables and Supabase migrations** (see Sections 11 and 13 below).

---

## 11. Environment Variable Configuration

Create a `.env` file in the project root based on `.env.example`:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key-placeholder
```

- `VITE_SUPABASE_URL` — Your Supabase project URL (found in **Project Settings → API**).
- `VITE_SUPABASE_PUBLISHABLE_KEY` — Your Supabase publishable/anon key (note: `src/config/env.ts` also supports `VITE_SUPABASE_ANON_KEY` as a fallback).

> Never commit `.env` or real project credentials to version control.

---

## 12. Running the Application Locally

Start the development server:

```bash
npm run dev
```

Other available scripts in `package.json`:

```bash
npm run lint     # Run Oxlint across the codebase
npm run build    # Type-check with tsc -b and build production bundle with Vite
npm run preview  # Preview the production build locally
```

---

## 13. Database and Supabase Setup

ProgressFit stores its SQL migrations in `database/migrations/`. Run them **in numerical order** inside the **Supabase Dashboard → SQL Editor** on a fresh project:

1. `database/migrations/001_core_schema.sql` — Creates the 7 core tables (`users`, `exercises`, `workout_templates`, `template_exercises`, `workouts`, `workout_exercises`, `sets`) with foreign keys, indexes, and Row Level Security (RLS) policies.
2. `database/migrations/002_auth_profile_trigger.sql` — Creates the `public.handle_new_user()` trigger function and `on_auth_user_created` trigger on `auth.users` to automatically insert a `public.users` profile row when a user signs up.
3. `database/migrations/003_exercise_library.sql` — Grants table permissions and seeds 58 starter exercises (`is_custom = false`, `created_by = NULL`).
4. `database/migrations/004_workout_templates.sql` — Configures grants, indexes, and policies for `workout_templates` and `template_exercises`.
5. `database/migrations/005_workout_sessions.sql` — Configures grants, constraints, and indexes for `workouts`, `workout_exercises`, and `sets`.
6. `database/migrations/006_user_profile_grants.sql` — Ensures RLS and grants `SELECT`, `INSERT`, and `UPDATE` on `public.users` to the `authenticated` role.

All migrations are written idempotently (`CREATE TABLE IF NOT EXISTS`, `DROP POLICY IF EXISTS` before `CREATE POLICY`, and `ON CONFLICT DO NOTHING` / `WHERE NOT EXISTS` for seeding).

---

## 14. Future Scope

Potential enhancements that build naturally on the existing architecture:

- **Configurable Weight Units:** Support switching between `lbs` and `kg` in user profile preferences with automatic conversion.
- **Rest Timer & Workout Notes:** Built-in rest countdown timer between sets and per-exercise/per-workout notes.
- **Automated Test Suite:** Add unit and component tests (e.g., Vitest + React Testing Library) for `progressionService`, `progressService`, and UI components.
- **Data Export:** Export workout history and personal records to CSV or JSON.
- **Bodyweight & Measurement Tracking:** Track body weight trends alongside strength metrics.

---

## 15. Developer

**Developed independently by:** Bandari Laxmi Sai Ritvik

**GitHub:** https://github.com/rithvikbandari22
