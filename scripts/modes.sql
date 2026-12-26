-- Which length of a round people like. The last 30 days.
-- npm run modes, or npm run modes -- --remote for the published game.
-- The game opens with a minute and a half, so look at who comes back to a mode, not only at the number of rounds.
with recent as (
  select * from public.rounds where started_at > now() - interval '30 days'
), by_player as (
  select round_seconds, player_id, count(*) as rounds from recent group by round_seconds, player_id
), latest as (
  select distinct on (player_id) player_id, round_seconds from recent order by player_id, started_at desc
), players as (
  select
    round_seconds,
    count(*) as players,
    count(*) filter (where rounds > 1) as came_back,
    count(*) filter (where exists (
      select from latest where latest.player_id = by_player.player_id and latest.round_seconds = by_player.round_seconds
    )) as stayed
  from by_player group by round_seconds
)
select
  round_seconds as "round, s",
  count(*) as rounds,
  players.players,
  round(100.0 * players.came_back / players.players) as "played it again, %",
  round(100.0 * players.stayed / players.players) as "it was their last mode, %",
  round(100.0 * avg((outcome is distinct from 'finished')::int)) as "left before the end, %",
  round(avg(played_seconds) filter (where outcome = 'left')::numeric) as "left at, s",
  round(100.0 * avg((winner = 'player')::int) filter (where outcome = 'finished')) as "won, %",
  round(avg(rivals_burnt) filter (where outcome = 'finished'), 1) as burnt,
  round(avg(level) filter (where outcome = 'finished'), 1) as level
from recent join players using (round_seconds)
group by round_seconds, players.players, players.came_back, players.stayed
order by round_seconds;
