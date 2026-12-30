-- Run once in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.transfers(
 id uuid primary key default gen_random_uuid(),
 code_hash text not null unique,
 kind text not null check(kind in ('text','image','file')),
 file_name text,
 mime_type text,
 object_path text not null unique,
 encrypted_size bigint not null default 0,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null,
 upload_complete boolean not null default false
);
create index if not exists transfers_expiry_idx on public.transfers(expires_at);
create table if not exists public.clipboard_admins(user_id uuid primary key references auth.users(id) on delete cascade,created_at timestamptz default now());
alter table public.transfers enable row level security;
alter table public.clipboard_admins enable row level security;
revoke all on public.transfers from anon,authenticated;
revoke all on public.clipboard_admins from anon,authenticated;
insert into storage.buckets(id,name,public,file_size_limit) values('clipboard-encrypted','clipboard-encrypted',false,104857600) on conflict(id) do update set public=false,file_size_limit=104857600;
-- Add an admin after creating their Supabase Auth user:
-- insert into public.clipboard_admins(user_id) values('AUTH_USER_UUID');
-- Optional automatic storage + database cleanup (enable pg_cron in Supabase first):
-- select cron.schedule('delete-expired-transfer-objects','*/15 * * * *',$delete from storage.objects where bucket_id='clipboard-encrypted' and name in (select object_path from public.transfers where expires_at < now());$);
-- select cron.schedule('delete-expired-transfer-rows','*/15 * * * *',$delete from public.transfers where expires_at < now();$);

-- Required for six-digit-code-only retrieval (server-held transfer key).
alter table public.transfers add column if not exists encryption_key text;


-- Store new six-digit codes so authorized admins can view them.
-- Existing codes cannot be recovered because only their hashes were stored.
ALTER TABLE public.transfers ADD COLUMN IF NOT EXISTS retrieval_code text;


-- Manual advertisements displayed on the public Cloud Clipboard homepage.
create table if not exists public.clipboard_ads(
 id uuid primary key default gen_random_uuid(),
 advertiser text,
 title text not null,
 description text,
 image_url text,
 target_url text not null,
 active boolean not null default true,
 starts_at timestamptz,
 ends_at timestamptz,
 impressions bigint not null default 0,
 clicks bigint not null default 0,
 created_at timestamptz not null default now()
);
create index if not exists clipboard_ads_active_dates_idx on public.clipboard_ads(active,starts_at,ends_at);
alter table public.clipboard_ads enable row level security;
revoke all on public.clipboard_ads from anon,authenticated;


-- Publicly readable advertisement images; uploads use short-lived signed URLs issued only to admins.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('clipboard-ad-images','clipboard-ad-images',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
