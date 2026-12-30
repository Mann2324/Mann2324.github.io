create extension if not exists pgcrypto;
create table if not exists public.clipboards(id uuid primary key default gen_random_uuid(),code_hash text not null unique,created_at timestamptz not null default now(),expires_at timestamptz not null);
create table if not exists public.clipboard_items(id uuid primary key default gen_random_uuid(),clipboard_id uuid not null references public.clipboards(id) on delete cascade,kind text not null check(kind in ('text','code','file','image')),title text,content text,file_path text,file_name text,mime_type text,file_size bigint,created_at timestamptz not null default now());
create index if not exists clipboard_items_clipboard_id_idx on public.clipboard_items(clipboard_id);
insert into storage.buckets(id,name,public,file_size_limit) values('clipboard-files','clipboard-files',false,20971520) on conflict(id) do update set public=false,file_size_limit=20971520;
alter table public.clipboards enable row level security;
alter table public.clipboard_items enable row level security;
revoke all on public.clipboards from anon,authenticated;
revoke all on public.clipboard_items from anon,authenticated;
-- Optional: enable pg_cron in Supabase, then schedule:
-- select cron.schedule('remove-expired-clipboards','*/15 * * * *',$$delete from public.clipboards where expires_at < now();$$);
