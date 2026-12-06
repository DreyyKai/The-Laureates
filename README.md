# The Laureates

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Supabase setup

1. Create a Supabase project, then copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `SUPABASE_SECRET_KEY` (or the legacy `SUPABASE_SERVICE_ROLE_KEY`) — server only, from Project Settings → API Keys → Secret keys
2. Run the files in [`supabase/migrations/`](supabase/migrations/) in order in the Supabase SQL editor (or with `supabase db push`). They create the schema and allow roster rows to exist before an email has been collected.
3. Populate `public.roster` with the real cohort records. A generated seed is in `supabase/seed/roster.sql` (kept out of git because it contains names and email addresses). Rows whose email is `null` have not submitted the class email form yet; the app sends those members to the form instead of issuing an OTP.
   - Emails must be lowercase, matric numbers uppercase, e.g. `CLS/19/MBB/00484`.
   - A member can only activate a row when the email and matric number match the official class list. The profile name always comes from the class list.
   - To add an email later without touching the app, update that row in `public.roster`:

   ```sql
   update public.roster
   set email = 'member@example.com'
   where matric_no = 'CLS/19/MBB/00484';
   ```

4. In Authentication → Emails, configure custom SMTP. Supabase only unlocks template editing after custom SMTP is set, and the built-in sender is rate-limited to a few messages per hour — so this is required, not optional, for a cohort of this size. Verify `thelaureates2025@gmail.com` as a sender with your SMTP provider and use it as the **Sender email**; the SMTP **username** is the provider's SMTP login, not the sender address.
5. Edit the **Confirm signup** and **Magic Link** email templates so they include `{{ .Token }}` — signup expects the 6-digit code, not a clickable link. Both templates matter: `shouldCreateUser` uses Confirm signup the first time and Magic Link on later requests. For example:

   ```html
   <h2>Your Laureates verification code</h2>
   <p>Enter this code in the portal:</p>
   <p style="font-size: 24px; font-weight: 700; letter-spacing: 4px;">
     {{ .Token }}
   </p>
   ```

   Remove `{{ .ConfirmationURL }}` entirely — this app is code-only and never uses the link.

   Keep the OTP length at 6 digits (Authentication → Providers → Email) so it matches the six-character input in the form.
6. Keep the Email provider enabled; phone/SMS auth is intentionally unused.
7. After the award committee chairman activates their own account, grant the chairman role (change the matric if it is someone else):

   ```sql
   update public.members
   set role = 'rep'
   where matric_no = 'CLS/19/MBB/00521';
   ```

   That account sees the "Award committee controls" panel in FYB Superlatives, where titles are created and nominations are opened or closed. Titles start empty by design.

   The feed/yearbook migration also creates the private `yearbook` storage bucket and its per-user policies automatically; no manual bucket setup is needed.

Signup is restricted to rows in `public.roster`. The API routes use the secret key to check the roster, while authenticated reads and writes use RLS.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
