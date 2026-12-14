# UNR Working Groups Registration

A lightweight working-group registration and capacity-management web app built for the **Nordic Youth Council (UNR) Yearly Session**. Designed with Nordic Co-operation visual identity (Norden Blue, the Nordic Council Swan emblem, Raleway & Open Sans typography) and backed by atomic SQL capacity checks to prevent overbooking.

## Features

- **Public Registration (`/`)**: Participants enter their name and optional organization/delegation, see live seat availability per working group, and receive a printable confirmation summary.
- **Atomic Capacity Locking**: Conditional SQL inserts enforce group seat limits and duplicate-name checks at the database level, preventing race-condition overbooking under concurrent signups.
- **Organizer Portal (`/admin`)**: Cookie-authenticated dashboard to create/edit/delete working groups, filter or search participants, reassign attendees between groups, and export participant rosters as UTF-8 CSV files.
- **Zero-Setup Local DB + Cloud Ready**: Uses a local SQLite database file (`unr_session.db`) out of the box, or switches automatically to **Neon PostgreSQL** (`POSTGRES_URL` / `DATABASE_URL`) or **Turso** (`TURSO_DATABASE_URL`) when configured.

## Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript)
- **Styling**: Tailwind CSS v4, `next/font/google` (`Raleway`, `Open Sans`), Lucide icons
- **Database**: `@libsql/client` (local SQLite / Turso) & `@neondatabase/serverless` (PostgreSQL)

## Quick Start

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   ```bash
   cp .env.example .env.local
   ```

   Update `ADMIN_PASSWORD` in `.env.local` (defaults to `change-me-admin` for local testing).

3. **Run the development server**

   ```bash
   npm run dev
   ```

   - Public registration: [http://localhost:3000](http://localhost:3000)
   - Organizer portal: [http://localhost:3000/admin](http://localhost:3000/admin)

## Deployment (Vercel)

1. Push the repository to GitHub and import it in Vercel.
2. Add environment variables in **Project Settings**:
   - `ADMIN_PASSWORD` — secret password for `/admin`
   - `POSTGRES_URL` (or `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN`) — persistent database connection for production
3. Deploy — tables are initialized automatically on first request.
