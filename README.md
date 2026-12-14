# AI Smart Notes

**Live Demo:** https://ai-smart-notes-ten.vercel.app

A clean, full-stack AI-powered notes application built with **React, TypeScript, Vite, Tailwind CSS, Supabase (PostgreSQL, Auth, Row-Level Security, Edge Functions), and the Gemini Interactions API (`@google/genai`)**, deployed on **Vercel**.

## Features

- **Authentication**: Email/password sign up, sign in, and session persistence via Supabase Auth.
- **Private Notes with Row-Level Security (RLS)**: PostgreSQL policies enforce `auth.uid() = user_id` on `SELECT`, `INSERT`, `UPDATE`, and `DELETE`.
- **Secure AI Analysis via Edge Function**: Clicking **Analyze with AI** invokes a Supabase Edge Function (`analyze-note`) that verifies the user's JWT, calls Gemini (`gemini-3.5-flash-lite` with automatic fallback to `gemini-4-hydrogen` and `gemini-3.1-flash-lite`) using a server-side secret (`GEMINI_API_KEY`), returns structured JSON (`summary`, `tags`, `action_items`), and persists the result to PostgreSQL.
- **Search & Tag Filtering**: Filter notes instantaneously by keyword or AI-generated tags.

## Architecture

```text
React + TypeScript (Vite / Vercel)
   ├── CRUD + Auth ──────────────► Supabase PostgreSQL (Protected by RLS)
   └── "Analyze with AI" (JWT) ──► Supabase Edge Function (Deno)
                                       ├── Verifies user JWT
                                       ├── Calls Gemini Interactions API (JSON Schema)
                                       └── Saves summary, tags & action items to Postgres
```

## Project Structure

```text
ai-smart-notes/
├── supabase/
│   ├── schema.sql                         # PostgreSQL table, index, trigger & RLS policies
│   └── functions/
│       └── analyze-note/
│           └── index.ts                   # Deno Edge Function calling Gemini API
├── src/
│   ├── types/note.ts                      # Shared TypeScript interfaces
│   ├── lib/supabase.ts                    # Supabase client initialization
│   ├── hooks/
│   │   ├── useAuth.ts                     # Auth state & actions
│   │   └── useNotes.ts                    # Notes CRUD & Edge Function invocation
│   ├── components/
│   │   ├── AuthForm.tsx
│   │   ├── Header.tsx
│   │   ├── NoteComposer.tsx
│   │   ├── NoteCard.tsx
│   │   ├── EmptyState.tsx
│   │   └── SetupNotice.tsx
│   ├── App.tsx
│   └── main.tsx
├── vercel.json                            # SPA rewrite rule for Vercel
└── .env.example
```

## Setup Guide

### 1. Supabase Database & RLS
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in Supabase Dashboard and run `supabase/schema.sql`.
3. (Optional for quick testing) In **Authentication -> Providers -> Email**, toggle off **Confirm email** so new signups log in immediately.

### 2. Deploy the Supabase Edge Function & Secret
Install Supabase CLI (or use `npx supabase`) and run:

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase secrets set GEMINI_API_KEY=<your-gemini-api-key>
npx supabase functions deploy analyze-note
```

### 3. Configure Frontend Environment
Copy `.env.example` to `.env` and fill in your values from **Supabase Dashboard -> Project Settings -> API**:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 4. Run Locally

```bash
npm install
npm run dev
```

### 5. Deploy to Vercel
1. Push the repository to GitHub (never commit `.env`).
2. Import the repository on [vercel.com](https://vercel.com).
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel **Project Settings -> Environment Variables**.
4. Click **Deploy** — `vercel.json` handles SPA rewrites automatically.
