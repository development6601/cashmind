# Cashmind (Frontend Demo)

AI-powered financial intelligence & business finance management — **Next.js + Tailwind CSS** frontend with synthetic JSON data. No backend in this phase.

## Pages (this phase)

- `/` — Marketing landing (3D hero + motion)
- `/login` — Sign in with validation & demo credentials
- `/signup` — Create account (session-scoped runtime users)
- Custom `404` — Production-style not-found page

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`npm run dev`, `build`, and `start` require a complete `.env.local` (see required keys in `.env.example`). Optional keys like `NEXT_PUBLIC_SHOW_DEMO_2FA_CODE` and `NEXT_PUBLIC_SPLINE_SCENE` do not block startup.

### Demo login

- Email: `demo@cashmind.app`
- Password: `Cashmind@Demo1`

## Data model (frontend-only)

- Seed users: `src/data/users.json`
- Landing copy: `src/data/landing.json`
- Auth session + newly signed-up users live in `sessionStorage` and reset when the tab session ends / you clear storage. Mutations feel live until refresh of seed-backed modules later.

## Gitignored local files

- `.env.local` — env secrets (stays at project root for Next.js)
- `.local/` — machine-only notes, build scratch, recordings (not committed)
