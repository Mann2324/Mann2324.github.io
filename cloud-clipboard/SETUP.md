# Cloud Clipboard setup (one-time)

This frontend is published at https://mann2324.github.io/cloud-clipboard/ . It needs a Supabase backend; GitHub Pages cannot securely store shared clipboard records or uploaded files by itself.

## A. Create Supabase project
1. Create a project at https://supabase.com.
2. In SQL Editor, run the SQL in `supabase-setup.sql` (in this folder).
3. In Project Settings → API, copy the Project URL and anon/public key.
4. Edit `app.js` and replace `YOUR_PROJECT_ID` and `YOUR_SUPABASE_ANON_KEY`.

## B. Deploy the backend function
1. Install Supabase CLI and run `supabase login`.
2. Download the function source from `supabase-function.ts` in this folder.
3. In a local Supabase CLI project, save it as `supabase/functions/clipboard/index.ts`.
4. Run `supabase link --project-ref YOUR_PROJECT_ID`.
5. Set the secret: `supabase secrets set SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY`.
6. Deploy: `supabase functions deploy clipboard --no-verify-jwt`.

Never put the service-role key in GitHub or app.js. The function checks the six-digit code itself.

## C. Use it
Open https://mann2324.github.io/cloud-clipboard/ and click New code. Enter the same code on another device. Anyone with the code can read, add and delete clipboard items. Every clipboard expires 24 hours after creation; adding items does not extend it. Files are limited to 20 MB each.

## Security note
Six-digit codes are convenient but have only one million possibilities. This implementation hashes codes in the database and stores files in a private bucket, but it does not include durable per-IP rate limiting. Do not use it for sensitive data or expose codes publicly. Add a rate-limit service before high-volume public use.

For reliable automatic cleanup of expired file objects, configure a scheduled cleanup job in Supabase. Opening an expired clipboard also removes its database record; the SQL includes an optional pg_cron job for expired database records.
