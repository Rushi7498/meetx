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
