# Conectida

**One world. Different fields. Connected people.**

Conectida is a global social network bringing people, interests, communities, and ideas together across disciplines.

## Product direction

- One identity across personal, creator, and organisation experiences.
- Field-based communities and interest discovery.
- Cross-field discovery through the CrossConnect concept.
- Responsive web experience designed to become an installable PWA.
- AI capabilities designed around user control, privacy, and useful discovery.

## Technology foundation

- Next.js App Router 15
- React and TypeScript
- Tailwind CSS
- Supabase Auth, PostgreSQL, and Row Level Security
- Vercel deployments

## Environment variables

Configure these in Vercel for Production, Preview, and Development:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Only the Supabase publishable key belongs in browser-accessible variables. Never add a Supabase secret or service-role key to a `NEXT_PUBLIC_*` variable.

In the Supabase Dashboard, set the Auth **Site URL** to the production Conectida URL and add the production and Vercel preview callback URLs to the Auth redirect allow list:

- `https://YOUR-PRODUCTION-DOMAIN/auth/callback`
- `https://YOUR-PREVIEW-DOMAIN/auth/callback`

## Current implementation

- Email/password registration and sign-in.
- Email confirmation callback and password recovery flow.
- Cookie-based Supabase SSR sessions with Next.js middleware refresh.
- Protected member workspace.
- Profile onboarding with username, display name, account type, and interest selection.
- Profile, field, and interest tables protected by Row Level Security.
- Member profiles are private by default. Public discovery controls will be introduced only with appropriate privacy and safety safeguards.

## Development

Requirements: Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Quality checks

```bash
npm run lint
npm run typecheck
npm run build
```

## Project status

The initial landing page and identity/onboarding foundation are implemented. The social feed, communities, messaging, media, AI discovery, and moderation systems are future development stages and are not represented as live features yet.

## Ownership

AIOWtech
