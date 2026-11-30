# MeetX

Browser-based meeting and webinar platform prototype.

## Current MVP
- Next.js 16 App Router + TypeScript
- Supabase email/password authentication for meeting hosts
- Email confirmation callback and protected host account page
- Supabase Postgres meeting and participant tables
- Authenticated host room creation with a cryptographically random 12-character room code
- Guest participants join with a display name only; no account, email or password required
- Guest access is maintained by a random, HTTP-only, room-scoped cookie; only a SHA-256 token hash is stored in the database
- Join by room code or invite URL
- Host membership created automatically
- Participant capacity enforcement (2–1,000)
- Row Level Security on exposed database tables

## Important: live media is not connected yet
MeetX currently creates and manages protected meeting rooms and participant membership. It does **not** yet transmit live audio/video or screen sharing. The 1,000 setting is a database room-capacity limit, not a verified simultaneous live audio/video capacity. WebRTC media, host moderation, recording and large-scale load testing are future stages. Do not promise production video meetings or 1,000 concurrent media participants until those systems are deployed and load-tested.

## Run locally
```bash
npm install
npm run dev
```

## Supabase environment variables
Set these in Vercel and in local `.env.local`:
```bash
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Never put a Supabase secret/service-role key in browser code or commit it to the repository.

## Routes
- `/` — create a meeting or join by code/invite link
- `/signup` — host email/password registration
- `/login` — host email/password login
- `/auth/callback` — PKCE email confirmation callback
- `/account` — authenticated host account page
- `/meeting/[roomId]` — host room or guest name-entry / participant room

Only the host needs a MeetX account. Guests enter their display name after opening a meeting invite. Guest access is checked using a random room-specific token stored as an HTTP-only cookie and a hash in the database. Room capacity is checked while locking the meeting row to prevent concurrent over-capacity joins.

## Database
Migrations are in `supabase/migrations`:
- `20261130000100_create_profiles.sql` — user profiles and signup trigger
- `20261130000200_create_meetings_and_rooms.sql` — meetings, participants, RLS and room operations
- `20261130000300_secure_room_rpc_functions.sql` — privileged room functions in the non-exposed `private` schema with authenticated-only wrappers
- `20261130000400_increase_meeting_capacity_to_1000.sql` — raises the database constraint to 1,000 participants
- `20261130000500_allow_guest_meeting_participants.sql` — enables secure account-free guest participants

The `public.profiles`, `public.meetings` and `public.meeting_participants` tables have RLS enabled. Guest RPCs are callable without login but only return room details when presented with the matching high-entropy guest token.

## Supabase Auth URL configuration
In Supabase Dashboard → Authentication → URL Configuration:
- Site URL: `https://meetx-phoenix-tech.vercel.app`
- Redirect URLs:
  - `https://meetx-phoenix-tech.vercel.app/auth/callback`
  - `https://meetx-beryl.vercel.app/auth/callback`
  - `https://meetx-git-main-phoenix-tech.vercel.app/auth/callback`
  - `http://localhost:3000/auth/callback`

Add any additional production or preview callback URL before using it.