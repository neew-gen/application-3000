create extension if not exists pg_cron;

create schema private;

create table public.players (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (nickname ~ '^[[:alnum:]_-]([[:alnum:] _-]{0,14}[[:alnum:]_-])$'),
  created_at timestamptz not null default now()
);
create unique index players_nickname_key on public.players (lower(nickname));

create table public.rounds (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players (id) on delete cascade,
  language text not null check (language in ('ru', 'en')),
  device text not null check (device in ('computer', 'phone')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  outcome text check (outcome in ('finished', 'left')),
  winner text check (winner in ('player', 'hr', 'bot')),
  played_seconds real check (played_seconds between 0 and 91),
  offer_seconds real check (offer_seconds between 0 and played_seconds + 0.1),
  first_offer_second real check (first_offer_second between 0 and played_seconds + 0.1),
  offer_pickups smallint check (offer_pickups between 0 and 100),
  rivals_burnt smallint check (rivals_burnt between 0 and 400),
  burnouts smallint check (burnouts between 0 and 40),
  hits_taken smallint check (hits_taken between 0 and 400),
  pauses smallint check (pauses between 0 and 1000),
  level smallint check (level between 1 and 40),
  upgrades_offered text[] check (cardinality(upgrades_offered) <= 120),
  upgrades_taken text[] check (upgrades_taken <@ upgrades_offered),
  skill_uses jsonb check (jsonb_typeof(skill_uses) = 'object' and length(skill_uses::text) < 200),
  check ((outcome is null) = (finished_at is null)),
  check ((outcome = 'finished') = (winner is not null))
);
create index rounds_player_id_started_at_idx on public.rounds (player_id, started_at desc);
create index rounds_finished_at_idx on public.rounds (finished_at) where outcome = 'finished';

create table public.round_logs (
  round_id uuid primary key references public.rounds (id) on delete cascade,
  events jsonb not null check (jsonb_typeof(events) = 'array' and length(events::text) < 50000),
  created_at timestamptz not null default now()
);
create index round_logs_created_at_idx on public.round_logs (created_at);

alter table public.players enable row level security;
alter table public.rounds enable row level security;
alter table public.round_logs enable row level security;
revoke all on public.players, public.rounds, public.round_logs from public, anon, authenticated;

create function private.leaderboard_places(ranking text, since timestamptz)
returns table (place bigint, player_id uuid, nickname text, score numeric)
language sql stable set search_path = ''
as $$
  with scores as (
    select
      rounds.player_id,
      case ranking
        when 'offers' then count(*) filter (where rounds.winner = 'player')
        when 'share' then round(max(least(rounds.offer_seconds / rounds.played_seconds, 1) * 100)::numeric, 1)
        when 'burnt' then max(rounds.rivals_burnt)
        when 'level' then max(rounds.level)
      end as score
    from public.rounds
    where rounds.outcome = 'finished' and rounds.finished_at >= since
    group by rounds.player_id
  )
  select
    row_number() over (order by scores.score desc, players.created_at, players.id),
    players.id,
    players.nickname,
    scores.score
  from scores
  join public.players on players.id = scores.player_id
  where scores.score > 0
$$;

create function private.start_of_period(period text)
returns timestamptz
language sql stable set search_path = ''
as $$
  select case period when 'week' then now() - interval '7 days' when 'all' then '-infinity'::timestamptz end
$$;

create function public.take_nickname(wanted text)
returns table (status text, nickname text)
language plpgsql security definer set search_path = ''
as $$
declare
  trimmed text := btrim(wanted);
  saved text;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;

  -- The game itself calls people by these names.
  if lower(trimmed) in ('hr', 'вы', 'you') then return query select 'taken', trimmed; return; end if;

  insert into public.players (id, nickname) values (auth.uid(), trimmed) on conflict do nothing;
  select players.nickname into saved from public.players where players.id = auth.uid();
  return query select case when saved is null then 'taken' else 'saved' end, coalesce(saved, trimmed);
exception
  when check_violation then return query select 'invalid', trimmed;
end
$$;

create function public.start_round(language text, device text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  round_id uuid;
begin
  if (
    select count(*) from public.rounds
    where rounds.player_id = auth.uid() and rounds.started_at > now() - interval '1 day'
  ) >= 300 then raise exception 'too_many_rounds'; end if;
  insert into public.rounds (player_id, language, device)
  values (auth.uid(), start_round.language, start_round.device)
  returning id into round_id;
  return round_id;
end
$$;

create function public.finish_round(round_id uuid, result jsonb, events jsonb)
returns table (ranking text, place bigint)
language plpgsql security definer set search_path = ''
as $$
declare
  is_finished boolean := coalesce(result ->> 'outcome' = 'finished', false);
begin
  update public.rounds set
    finished_at = now(),
    outcome = result ->> 'outcome',
    winner = result ->> 'winner',
    played_seconds = (result ->> 'played_seconds')::real,
    offer_seconds = (result ->> 'offer_seconds')::real,
    first_offer_second = (result ->> 'first_offer_second')::real,
    offer_pickups = (result ->> 'offer_pickups')::smallint,
    rivals_burnt = (result ->> 'rivals_burnt')::smallint,
    burnouts = (result ->> 'burnouts')::smallint,
    hits_taken = (result ->> 'hits_taken')::smallint,
    pauses = (result ->> 'pauses')::smallint,
    level = (result ->> 'level')::smallint,
    upgrades_offered = array(select jsonb_array_elements_text(result -> 'upgrades_offered')),
    upgrades_taken = array(select jsonb_array_elements_text(result -> 'upgrades_taken')),
    skill_uses = result -> 'skill_uses'
  where rounds.id = finish_round.round_id
    and rounds.player_id = auth.uid()
    and rounds.outcome is null
    and result ->> 'outcome' is not null
    and (result ->> 'played_seconds' is not null)
    and (result ->> 'offer_seconds' is not null)
    and (result ->> 'rivals_burnt' is not null)
    -- The start is saved a moment after the round begins, hence the five spare seconds.
    and now() - rounds.started_at >= make_interval(secs => (result ->> 'played_seconds')::real - 5)
    and (not is_finished or (
      (result ->> 'played_seconds')::real >= 89
      -- Only the newest round counts, otherwise a hundred rounds could run at the same time.
      and not exists (
        select from public.rounds as newer
        where newer.player_id = rounds.player_id and newer.started_at > rounds.started_at
      )
    ));
  if not found then raise exception 'round_not_accepted'; end if;

  insert into public.round_logs (round_id, events) values (finish_round.round_id, finish_round.events);

  if not is_finished then return; end if;
  return query
    select rankings.name, places.place
    from unnest(array['offers', 'share', 'burnt', 'level']) as rankings (name)
    cross join lateral private.leaderboard_places(rankings.name, private.start_of_period('week')) as places
    where places.player_id = auth.uid();
end
$$;

create function public.get_leaderboard(ranking text, period text)
returns table (place bigint, nickname text, score numeric, is_you boolean)
language sql stable security definer set search_path = ''
as $$
  select places.place, places.nickname, places.score, places.player_id is not distinct from auth.uid()
  from private.leaderboard_places(get_leaderboard.ranking, private.start_of_period(get_leaderboard.period)) as places
  where places.place <= 50 or places.player_id = auth.uid()
  order by places.place
$$;

create function public.get_bot_nicknames()
returns setof text
language sql volatile security definer set search_path = ''
as $$
  select players.nickname
  from public.players
  where players.id is distinct from auth.uid()
    and exists (select from public.rounds where rounds.player_id = players.id and rounds.outcome = 'finished')
  order by random()
  limit 40
$$;

revoke execute on all functions in schema public, private from public, anon, authenticated;
grant execute on function public.get_leaderboard, public.get_bot_nicknames to anon, authenticated;
grant execute on function public.take_nickname, public.start_round, public.finish_round to authenticated;

select cron.schedule(
  'delete old round logs', '17 4 * * *',
  $$delete from public.round_logs where created_at < now() - interval '30 days'$$
);
