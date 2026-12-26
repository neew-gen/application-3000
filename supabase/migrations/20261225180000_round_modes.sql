-- A round lasts a minute and a half, two or three minutes. Every length has its own leaderboard: a longer round gives more of everything.
alter table public.rounds
  add column round_seconds smallint not null default 90 check (round_seconds in (90, 120, 180)),
  drop constraint rounds_played_seconds_check,
  drop constraint rounds_rivals_burnt_check,
  add constraint rounds_rivals_burnt_check check (rivals_burnt between 0 and 1000),
  add check (played_seconds between 0 and round_seconds + 1);

drop index public.rounds_finished_at_idx;
create index rounds_round_seconds_finished_at_idx on public.rounds (round_seconds, finished_at) where outcome = 'finished';

alter table public.round_logs
  drop constraint round_logs_events_check,
  add constraint round_logs_events_check check (jsonb_typeof(events) = 'array' and length(events::text) < 120000);

drop function public.get_leaderboard, public.start_round, private.leaderboard_places;

create function private.leaderboard_places(ranking text, since timestamptz, round_seconds smallint)
returns table (place bigint, player_id uuid, nickname text, score numeric)
language sql stable set search_path = ''
as $$
  with scores as (
    select
      rounds.player_id,
      case ranking
        when 'offers' then count(*) filter (where rounds.winner = 'player')
        when 'seconds' then round(max(rounds.offer_seconds)::numeric, 1)
        when 'burnt' then max(rounds.rivals_burnt)
        when 'level' then max(rounds.level)
      end as score
    from public.rounds
    where rounds.outcome = 'finished' and rounds.finished_at >= since
      and rounds.round_seconds = leaderboard_places.round_seconds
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

-- The default is for a page opened before this change.
create function public.start_round(language text, device text, round_seconds smallint default 90)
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
  insert into public.rounds (player_id, language, device, round_seconds)
  values (auth.uid(), start_round.language, start_round.device, start_round.round_seconds)
  returning id into round_id;
  return round_id;
end
$$;

create or replace function public.finish_round(round_id uuid, result jsonb, events jsonb)
returns table (ranking text, place bigint)
language plpgsql security definer set search_path = ''
as $$
declare
  round_length smallint;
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
      (result ->> 'played_seconds')::real >= rounds.round_seconds - 1
      -- Only the newest round counts, otherwise a hundred rounds could run at the same time.
      and not exists (
        select from public.rounds as newer
        where newer.player_id = rounds.player_id and newer.started_at > rounds.started_at
      )
    ))
  returning rounds.round_seconds into round_length;
  if not found then raise exception 'round_not_accepted'; end if;

  insert into public.round_logs (round_id, events) values (finish_round.round_id, finish_round.events);

  if not is_finished then return; end if;
  return query
    select rankings.name, places.place
    from unnest(array['offers', 'seconds', 'burnt', 'level']) as rankings (name)
    cross join lateral private.leaderboard_places(rankings.name, private.start_of_period('week'), round_length) as places
    where places.player_id = auth.uid();
end
$$;

create function public.get_leaderboard(ranking text, period text, round_seconds smallint default 90)
returns table (place bigint, nickname text, score numeric, is_you boolean)
language sql stable security definer set search_path = ''
as $$
  select places.place, places.nickname, places.score, places.player_id is not distinct from auth.uid()
  from private.leaderboard_places(
    get_leaderboard.ranking, private.start_of_period(get_leaderboard.period), get_leaderboard.round_seconds
  ) as places
  where places.place <= 50 or places.player_id = auth.uid()
  order by places.place
$$;

revoke execute on function private.leaderboard_places, public.start_round, public.get_leaderboard from public, anon, authenticated;
grant execute on function public.get_leaderboard to anon, authenticated;
grant execute on function public.start_round to authenticated;
