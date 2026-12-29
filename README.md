# Conectida

One world. Every voice. Unlimited connections. A social network by AIOWtech.

Next.js 15 (App Router) · React 18 · TypeScript · Tailwind CSS · Radix UI · Lucide · Supabase (auth, Postgres, storage, realtime) · PWA.

## Run it

1. Create a Supabase project and run `supabase/schema.sql` in the SQL editor (fresh project).
2. In Authentication, URL configuration, add your site URL and `<site>/auth/callback` as redirect URLs.
3. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. `npm install` then `npm run dev`.
5. Deploy to Vercel with the same environment variables.

## Conectida AI

Conectida AI uses the OpenRouter chat completions API. Add the server-only `OPENROUTER_API_KEY` environment variable in Vercel to enable it. The default `OPENROUTER_MODEL=openrouter/free` automatically selects an available free model; you can override it with another model ID supported by your OpenRouter account. Never expose the key with a `NEXT_PUBLIC_` prefix. Free model availability, rate limits and context limits are controlled by OpenRouter and can change.

AI output is always an editable draft; nothing is published without the user pressing Post. AI remains available to Premium and Premium Plus subscribers, with an app-level limit of 50 requests per user per day.

## What is included

- Auth: sign up, sign in, sign out, password recovery, email verification, onboarding (account type, username, interests, photo).
- Home feed (For You, Following, Communities, Trending), stories with viewer, reactions and replies, composer for all post types, comments with nested replies, reposts, bookmarks, reports.
- Explore, global search (people, organisations, posts, videos, communities, topics, events), short-video feed.
- Profiles for Personal, Creator and Organisation accounts, follow, connect, block, restrict, edit profile.
- Connections: requests, discovery with mutual connections, followers and following.
- Communities: create, public or private, join requests, member directory, roles, rules, moderation queue and reports.
- Messaging: direct and group chats, attachments (private storage, signed URLs), reactions, replies, read receipts, typing, online status, message search.
- Notifications with categories, unread badges and preferences. Events with RSVP, attendees and live discussion. Jobs and opportunities with saved items.
- Settings: account, privacy, security, notifications, appearance, blocked accounts, deactivation and deletion.

## Notes

- There is no seed or demo data. Every list shows a real empty state until people use the app.
- All access control is enforced by Postgres row level security in `supabase/schema.sql`. The anon key is public by design; the AI key never reaches the browser.
- Run `select purge_expired_stories();\` on a Supabase cron schedule to clear old stories.
- Run `npm run typecheck` and `npm run build` after installing dependencies.

## Memberships and Stripe billing

The app includes Free, Premium ($2.99/month) and Premium Plus ($7.99/month) plans. Apply `supabase/migrations/202612190001_subscriptions.sql` before deploying this feature.

Set these server-only Vercel environment variables for each environment you intend to test: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and `SUPABASE_SERVICE_ROLE_KEY`. Keep all three private; never expose them with a `NEXT_PUBLIC_` prefix. Add a Stripe webhook endpoint at `/api/stripe/webhook` for `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, and `customer.subscription.deleted`. Enable Adaptive Pricing for subscriptions in Stripe Dashboard to allow Stripe Checkout to present local currencies where supported. The integration uses USD as its base price and Stripe handles local-currency presentment and conversion. Configure the Stripe Billing Portal in the Dashboard before enabling customer self-service billing.

The Stripe account and business representative must meet Stripe's age and eligibility requirements. Do not use another person's identity or account without their informed authorization.
