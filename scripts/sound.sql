-- Who switches on the voices ("Don't yell at me" is on for a new player) and who switches off the whole sound. The last 30 days.
-- npm run sound, or npm run sound -- --remote for the published game.
-- A player is counted once, by the last round.
with recent as (
  select * from public.rounds where started_at > now() - interval '30 days' and sound is not null
), latest as (
  select distinct on (player_id) player_id, sound, device from recent order by player_id, started_at desc
), rounds_by_sound as (
  select sound, count(*) as rounds, round(100.0 * avg((outcome = 'left')::int)) as left_early from recent group by sound
)
select
  latest.sound,
  count(*) as players,
  round(100.0 * count(*) / sum(count(*)) over ()) as "of all players, %",
  count(*) filter (where latest.device = 'phone') as "on a phone",
  rounds_by_sound.rounds,
  rounds_by_sound.left_early as "left before the end, %"
from latest join rounds_by_sound using (sound)
group by latest.sound, rounds_by_sound.rounds, rounds_by_sound.left_early
order by players desc;
