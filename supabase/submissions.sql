-- Backup copy of every seat/clip form submission (applied Dec 17, 2026).
-- Read them in Supabase: Table Editor -> submissions.
create table public.submissions (
  id bigint generated always as identity primary key,
  form text not null check (char_length(form) <= 80),
  data jsonb not null check (pg_column_size(data) < 16000),
  created_at timestamptz not null default now()
);
alter table public.submissions enable row level security;
create policy "anyone can submit a form" on public.submissions for insert to anon with check (true);
grant insert on public.submissions to anon;
revoke select, update, delete on public.submissions from anon, authenticated;
