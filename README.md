# Conectida

**One world. Every voice. Unlimited connections.**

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

## Implemented product

- Email/password registration and sign-in, email confirmation, and password recovery.
- Protected member workspace with persistent light/dark appearance preference.
- Profile onboarding and editing for personal, creator, and organisation accounts, including opt-in member discovery.
- Private-by-default profiles, accepted connection requests, and connection-only post visibility.
- Text posts, polls, private drafts, post editing and deletion, reactions, comments, reposts, and saved posts.
- Private one-to-one messaging and notifications, including live notification updates.
- Invitation-based communities with owner approval, discussions, community events, and event RSVPs.
- Member search and profile discovery for members who opt in.
- Blocking, content reports, and moderator review.
- Supabase Auth sessions, PostgreSQL, and Row Level Security.

## Still in development

The following items in the product roadmap are not yet available and are not represented as working features:

- Story publishing/viewing, image and video uploads, media posts, and short-form video.
- Follow-based feeds, public trending topics, and recommendations.
- Search across posts, communities, events, videos, and opportunities.
- Job and collaboration opportunity listings.
- Group messaging, message attachments, typing indicators, and message search.
- Nested comment replies, post sharing, and author follow controls.
- AI writing and discovery assistance.
- Dedicated security, notification, and appearance settings pages; account deactivation and deletion.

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

## Ownership

AIOWtech
