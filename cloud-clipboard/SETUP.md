# Cloud Clipboard — deployment

## What is included
- Text, image and any-file transfer up to 100 MB.
- Random six-digit retrieval code and a private share link.
- Browser-side AES-256-GCM encryption before upload; the decryption key stays in the URL fragment and is never sent to Supabase.
- 24-hour expiry.
- Admin portal with authenticated metadata view and manual deletion.
- Ad placement placeholders.

## 1. Configure Supabase
1. Create a Supabase project at https://supabase.com.
2. In SQL Editor, run `supabase-setup.sql`.
3. In Project Settings → API, copy Project URL and anon/public key.
4. Replace `YOUR_PROJECT_ID` and `YOUR_SUPABASE_ANON_KEY` in both `app.js` and `admin.js`. These are public browser credentials; never use the service-role key in frontend files.

## 2. Deploy Edge Function
1. Install Supabase CLI and sign in: `supabase login`.
2. Create a local project and place `supabase-function.ts` at `supabase/functions/clipboard/index.ts`.
3. Link project: `supabase link --project-ref YOUR_PROJECT_ID`.
4. Deploy: `supabase functions deploy clipboard`.
5. The deployed function uses Supabase's SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.

## 3. Create the first admin
1. In Supabase Dashboard → Authentication → Users, create an admin user with email/password.
2. Copy that user's UUID.
3. In SQL Editor run: `insert into public.clipboard_admins(user_id) values('PASTE-USER-UUID');`
4. Open `https://mann2324.github.io/cloud-clipboard/admin.html` and sign in.

Only users listed in clipboard_admins can use admin actions. Admins see transfer metadata but cannot decrypt file content or see the private encryption key.

## 4. Configure ads
The site includes ad placement areas. Create an AdSense account at https://adsense.google.com, complete site review/approval, then add the publisher script and your ad-unit code to index.html. Do not click your own ads. Earnings are not guaranteed and depend on approval, eligible traffic and advertiser demand.

## Security and product behavior
Enable the two optional pg_cron cleanup statements in the SQL setup after enabling pg_cron, so expired encrypted storage objects and metadata are deleted automatically. The six-digit code identifies a transfer; it is not the encryption key. The recipient needs the full private share link (or the key from it) to decrypt. This is necessary for genuine end-to-end encryption. The key is stored in the URL fragment, which browsers do not send to the server. Anyone holding the full link can decrypt the transfer, so share it privately.

The backend stores encrypted bytes only. Admins can delete transfers but cannot inspect contents. A 6-digit code has limited entropy; this starter uses hashed codes but production launch should add per-IP rate limiting, abuse throttling, monitoring, and scheduled storage cleanup. Expiry metadata is 24 hours; configure a scheduled cleanup job to remove expired storage objects. Supabase storage and bandwidth quotas/pricing apply.

This project has not been connected to a Supabase project or deployed from GitHub. Configure the project and function before live transfers can work.
