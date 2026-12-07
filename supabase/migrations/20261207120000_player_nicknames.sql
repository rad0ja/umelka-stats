-- Player nicknames: the names players go by on the board ("Hanys", "Stary", ...),
-- used by the board-draft skill to match handwritten names to players.
-- A player can have several (spellings vary with whoever holds the chalk); a nickname
-- belongs to at most one player, ignoring case, accents and surrounding spaces.
-- Seed values were read off the 2026-12-01 board photo and checked against that match's saved goals/assists.

create extension if not exists unaccent with schema extensions;

alter table public.players
    add column if not exists nicknames text[] not null default '{}';

-- "VLADKO", " vladko " and "Vladko" all compare equal; so do "Švarc" and "Svarc".
create or replace function public.normalize_nickname(n text)
returns text
language sql
stable
set search_path = ''
as $$
    select lower(extensions.unaccent(btrim(n)))
$$;

create or replace function public.validate_player_nicknames()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
    clash text;
begin
    if exists (select 1 from unnest(new.nicknames) n where n is null or btrim(n) = '' or length(n) > 30) then
        raise exception 'Nicknames must be 1-30 characters';
    end if;

    if (select count(*) from unnest(new.nicknames))
       <> (select count(distinct public.normalize_nickname(n)) from unnest(new.nicknames) n) then
        raise exception 'Player % has the same nickname twice', new.name;
    end if;

    select format('"%s" already belongs to %s', nn, p.name) into clash
    from public.players p
    cross join lateral unnest(p.nicknames) pn
    cross join lateral unnest(new.nicknames) nn
    where p.id <> new.id
      and public.normalize_nickname(pn) = public.normalize_nickname(nn)
    limit 1;

    if clash is not null then
        raise exception 'Nickname %', clash;
    end if;

    return new;
end
$$;

drop trigger if exists trg_validate_player_nicknames on public.players;
create trigger trg_validate_player_nicknames
    before insert or update of nicknames on public.players
    for each row execute function public.validate_player_nicknames();

-- Seed (by name, so the migration doesn't hardcode generated ids)
update public.players p
set nicknames = s.nicknames
from (values
    ('Patrik Hronek',    array['Patrik']),
    ('Jan Radoch',       array['Hanys']),
    ('Marek Janicek',    array['Maro']),
    ('Martin Tomco',     array['Veduci']),
    ('Martin Janota',    array['Martino']),
    ('Petr Jeglik',      array['Stary']),
    ('Lukas Aprias',     array['Luky']),
    ('Martin Schwarz',   array['Schwarzi']),
    ('Vlada Gromotovic', array['Vladko']),
    ('KOZLIK',           array['Kozlik'])
) as s(name, nicknames)
where p.name = s.name
  and p.nicknames = '{}';
