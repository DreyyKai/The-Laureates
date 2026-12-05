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
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (anon public or publishable key)
   - `SUPABASE_SERVICE_ROLE_KEY` (service role or secret key — server only)
2. Run [`supabase/migrations/20261203000000_init.sql`](supabase/migrations/20261203000000_init.sql) in the Supabase SQL editor. It creates the empty schema only; there is no seed data.
3. Populate `public.roster` with real cohort records. Emails must be lowercase and matric numbers uppercase:

   ```sql
   insert into public.roster (matric_no, email, full_name)
   values ('MED/20/001', 'member@example.com', 'Member Name');
   ```

4. In Authentication → Emails, configure custom SMTP. The built-in sender is for testing only and is heavily rate-limited.
5. Edit the **Confirm signup** and **Magic Link** email templates so they include `{{ .Token }}` — signup expects the 6-digit code, not a clickable link.
6. Keep the Email provider enabled; phone/SMS auth is intentionally unused.

Signup is restricted to rows in `public.roster`. The API routes use the service-role key to check the roster, while authenticated reads and writes use RLS.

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
