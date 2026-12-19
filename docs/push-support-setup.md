# Conectida push notifications and support email setup

## Device push notifications

1. Apply `supabase/migrations/202612190002_push_subscriptions.sql` to the Conectida Supabase project.
2. Generate VAPID keys from the project root:
   ```bash
   npx web-push generate-vapid-keys
   ```
3. Add these Vercel environment variables to Production and Preview as needed:
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`: the VAPID public key
   - `VAPID_PUBLIC_KEY`: the same public key
   - `VAPID_PRIVATE_KEY`: the private key (server-only)
   - `VAPID_SUBJECT`: `mailto:aiowtechs@gmail.com`
   - `SUPABASE_SERVICE_ROLE_KEY`: the Supabase service-role key (server-only)
   - `PUSH_SEND_SECRET`: a long random secret used only for the database webhook
4. In Supabase Dashboard → Database → Webhooks, create a webhook:
   - Table: `public.notifications`
   - Event: INSERT
   - Type: HTTP Request / POST
   - URL: `https://conectida.vercel.app/api/push/send`
   - Header: `Authorization: Bearer <the exact PUSH_SEND_SECRET value>`
   - Header: `Content-Type: application/json`
5. Redeploy Conectida after adding the Vercel variables. Each signed-in user enables push separately in Settings → Notifications on every device/browser.

The webhook sends a generic alert when a new in-app notification row is created. The notification itself remains available in the Conectida notifications feed.

## In-app support contact

1. Create or use a Resend account and verify a sender domain you control.
2. Set these Vercel variables:
   - `RESEND_API_KEY`: Resend API key (server-only)
   - `RESEND_FROM_EMAIL`: a verified sender, for example `Conectida Support <support@your-verified-domain>`
3. Redeploy. The sign-in and sign-up footer opens an in-app support form. Submissions are sent server-side to `aiowtechs@gmail.com`; the visitor's email app is never opened. Replies can be sent directly to the visitor using the reply-to address.

Do not put service-role, VAPID private, Resend, or webhook secrets in any `NEXT_PUBLIC_*` variable.
