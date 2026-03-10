# MediApp - Hospital Appointment System

A full-featured Progressive Web App (PWA) for hospital/clinic appointment management built with Next.js 16, Supabase, and TypeScript.

## Features

### Three Role-Based Dashboards

- **Admin**: Hospital approval workflow, analytics dashboard with charts, platform-wide metrics
- **Hospital/Clinic**: Doctor management, appointment management, prescription creation, patient chat, patient records
- **Patient**: Doctor browsing, appointment booking, prescription viewing, medicine reminders, lab report management, doctor reviews, chat

### Core Modules

- **Authentication**: Email/password auth with role-based routing and middleware protection
- **Hospital Registration**: Multi-step registration with admin approval workflow
- **Appointment Booking**: Multi-step flow with doctor selection, calendar date picker, time slot selection
- **Prescriptions**: Hospital-side creation with multi-medicine support; patient-side viewing with "Set Reminder" per medicine
- **Medicine Reminders**: Customizable frequency-based reminders with active/inactive toggle
- **Lab Reports**: Upload to Supabase Storage, download, categorized by report type
- **In-App Chat**: Real-time messaging using Supabase Realtime between patients and hospital staff
- **Doctor Ratings & Reviews**: Star ratings and comments on completed appointments
- **Analytics**: Admin dashboard with bar charts, pie charts for appointments, specializations, and status distribution
- **Multi-Language**: English and Hindi (i18n via next-intl)
- **PWA**: Installable, offline-capable with service worker

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, TypeScript) |
| Database & Auth | Supabase (PostgreSQL + Auth + Storage + Realtime) |
| UI | Tailwind CSS + shadcn/ui |
| Charts | Recharts |
| State | TanStack Query + React hooks |
| Forms | React Hook Form + Zod |
| i18n | next-intl |
| PWA | @ducanh2912/next-pwa |
| Icons | Lucide React |
| Date Utils | date-fns |

## Getting Started

### Prerequisites

- Node.js 18+
- A Supabase project (free tier works)

### 1. Install dependencies

```bash
npm install
```

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Run the migration SQL from `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor
3. Create a Storage bucket named `lab-reports` (set to public or with appropriate policies)
4. Copy your project URL and anon key

### 3. Configure environment

Update `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Create an admin user

Sign up via the Supabase Auth dashboard or the app, then manually set the `role` to `admin` in the `profiles` table.

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project Structure

```
mediapp/
├── app/
│   ├── (auth)/           # Login, register, hospital registration
│   ├── admin/            # Admin dashboard, hospital approval, analytics
│   ├── hospital/         # Hospital dashboard, doctors, appointments, prescriptions, chat
│   ├── patient/          # Patient dashboard, booking, prescriptions, reminders, chat
│   └── api/auth/         # Auth callback
├── components/
│   ├── ui/               # shadcn/ui components
│   └── shared/           # Sidebar, page header, stat card, empty state
├── hooks/                # useAuth hook
├── lib/supabase/         # Supabase client (browser + server + middleware)
├── providers/            # React Query provider
├── types/                # TypeScript interfaces
├── messages/             # i18n translation files (en, hi)
├── i18n/                 # next-intl request config
├── supabase/migrations/  # Database schema SQL
├── middleware.ts          # Auth + role-based route protection
└── public/               # PWA manifest, icons
```

## Database Schema

The app uses 11 PostgreSQL tables with Row Level Security:

- `profiles` - User accounts with roles
- `hospitals` - Hospital/clinic registrations with approval status
- `doctors` - Doctor profiles per hospital
- `appointments` - Patient-doctor appointments
- `prescriptions` - Medicine prescriptions with JSONB medicines array
- `medicine_reminders` - Patient medicine reminder schedules
- `lab_reports` - Lab report files and metadata
- `reviews` - Doctor ratings and reviews
- `chats` / `messages` - Real-time chat system
- `notifications` - In-app notifications
