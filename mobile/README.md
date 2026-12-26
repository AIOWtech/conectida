# Conectida Mobile

Expo / React Native application for Android and iOS. This app is being added alongside the existing Next.js website; it does not replace the website or Supabase project.

## Local development

1. Install Node.js 22.13 or newer.
2. From this directory, run `npm install`.
3. Copy `.env.example` to `.env` and set:
   - `EXPO_PUBLIC_SUPABASE_URL`: the existing Conectida Supabase project URL.
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`: the existing Supabase publishable/anon key (safe for client use when RLS is correctly configured).
4. Run `npx expo start` and open the project in a compatible Expo Go or development build.

Never put a Supabase service-role key, Stripe secret, webhook secret, or other server secret in an `EXPO_PUBLIC_` variable.

## Cloud builds with GitHub Actions

The workflow at `.github/workflows/mobile-build.yml` runs when manually dispatched. Configure:

- GitHub repository secret `EXPO_TOKEN`: an access token from your Expo account.
- Create/link the EAS project once with `npx eas-cli@latest init` from this directory, then replace `SET_AFTER_CREATING_EAS_PROJECT` in `app.json` with the generated EAS project ID.
- Configure Android signing credentials in EAS. For iOS App Store/TestFlight builds, an eligible Apple Developer account and signing credentials are required.

Choose `preview` to create an installable Android APK (and an iOS internal build where credentials permit), or `production` for store-ready artifacts. GitHub Actions starts the cloud build; EAS performs the native compilation.

## Current implementation

- Supabase email/password sign-in and registration.
- Persistent mobile auth session.
- Live posts feed and text-post publishing.
- Initial navigation shell for Home, Explore, Messages, Alerts and Profile.

Explore, messaging, alerts, media uploads, reactions, comments, community tools, events, opportunities, push notifications and subscription flows still need their dedicated native screens and integration work. The mobile starter does not claim those unfinished areas are live yet.