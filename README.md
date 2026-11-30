# MeetX

Browser-based meeting and webinar platform prototype.

## Current MVP
- Next.js App Router + TypeScript
- Landing dashboard
- Create meeting room route
- Join meeting by room code
- Host-controlled speaker UX placeholder

## Planned integrations
- Jitsi self-hosted deployment for WebRTC media
- Secure moderator authentication/JWT
- Supabase Auth and Postgres
- Host-enforced camera/microphone speaker limits

## Important
The current meeting route is a UI prototype only. It does not yet transmit live audio/video. A public Jitsi test domain is not a production substitute. Production media hosting and load testing are required before promising 1,000 concurrent participants.

## Run locally
```bash
npm install
npm run dev
```

## Supabase Authentication

The app uses Supabase Auth with cookie-based SSR sessions via `@supabase/ssr`.

Required environment variables (set in Vercel and in local `.env.local`):
```bash
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Authentication routes:
- `/signup` — email/password registration (email confirmation is enabled by Supabase Auth settings)
- `/login` — email/password login
- `/auth/callback` — PKCE email confirmation callback
- `/account` — authenticated account page
- `/meeting/[roomId]` — protected meeting route

The `public.profiles` table is protected by RLS. Each signed-up user receives a profile row through a database trigger; users can read their own profile and update only their own display name.

### Supabase Auth URL configuration

In Supabase Dashboard → Authentication → URL Configuration:
- Set **Site URL** to your production MeetX domain, e.g. `https://meetx-phoenix-tech.vercel.app`.
- Add Redirect URLs for `https://meetx-phoenix-tech.vercel.app/auth/callback`, `https://meetx-beryl.vercel.app/auth/callback`, `https://meetx-git-main-phoenix-tech.vercel.app/auth/callback`, and local development `http://localhost:3000/auth/callback`.
- If using another Vercel domain, add its exact callback URL too.

Email confirmation links must be able to redirect to `/auth/callback`. Do not put a Supabase secret/service-role key in the browser or repository.
