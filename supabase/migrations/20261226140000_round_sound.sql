-- How a round sounded: with everything, without the voices ("Don't yell at me") or without any sound.
-- And how hard it was: from 0 to 1, a little different after every round.
alter table public.rounds
  add column sound text check (sound in ('all', 'no_voices', 'off')),
  add column difficulty real check (difficulty between 0 and 1);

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
    skill_uses = result -> 'skill_uses',
    sound = result ->> 'sound',
    difficulty = (result ->> 'difficulty')::real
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
