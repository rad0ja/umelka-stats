-- Feature flags: temporary app-wide switches (hidden stats, winter theme, goat easter egg)
-- that any logged-in user can flip from /admin without a deploy.
-- Seed values match what the code had hardcoded when this was added.

create table if not exists public.feature_flags (
    key        text primary key check (key ~ '^[a-z0-9_]{1,40}$'),
    enabled    boolean not null default false,
    config     jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
    updated_at timestamptz not null default now()
);

alter table public.feature_flags enable row level security;

grant select on public.feature_flags to anon, authenticated;
grant insert, update, delete on public.feature_flags to authenticated;

drop policy if exists "Public read" on public.feature_flags;
create policy "Public read" on public.feature_flags for select to anon, authenticated using (true);

drop policy if exists "Authenticated write" on public.feature_flags;
create policy "Authenticated write" on public.feature_flags for all to authenticated using (true) with check (true);

insert into public.feature_flags (key, enabled, config) values
    ('hidden_stats', false, '{}'),
    ('winter_theme', true,  '{}'),
    ('goat_egg',     true,  '{"playerId": "7921e286-4140-4b94-9546-843b721b22ef"}')
on conflict (key) do nothing;
