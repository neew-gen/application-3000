-- Two more lists: the time with the offer and the burnt out rivals of all games together. Places after a round still come from the best game.
create or replace function private.leaderboard_places(ranking text, since timestamptz, round_seconds smallint)
returns table (place bigint, player_id uuid, nickname text, score numeric)
language sql stable set search_path = ''
as $$
  with scores as (
    select
      rounds.player_id,
      case ranking
        when 'offers' then count(*) filter (where rounds.winner = 'player')
        when 'seconds' then round(max(rounds.offer_seconds)::numeric, 1)
        when 'seconds_total' then round(sum(rounds.offer_seconds::numeric), 1)
        when 'burnt' then max(rounds.rivals_burnt)
        when 'burnt_total' then sum(rounds.rivals_burnt)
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
