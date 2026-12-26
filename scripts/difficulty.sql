-- Does the difficulty fit the players: at any difficulty about a half of the rounds should be won. The last 30 days.
-- npm run difficulty, or npm run difficulty -- --remote for the published game.
select
  width_bucket(difficulty, 0, 1.0001, 5) as "fifth, from easy to hard",
  count(*) as rounds,
  count(distinct player_id) as players,
  round(100.0 * avg((winner = 'player')::int) filter (where outcome = 'finished')) as "won, %",
  round(100.0 * avg((outcome = 'left')::int)) as "left before the end, %",
  round(avg(offer_seconds) filter (where outcome = 'finished')::numeric, 1) as "with the offer, s",
  round(avg(burnouts) filter (where outcome = 'finished'), 1) as burnouts
from public.rounds
where started_at > now() - interval '30 days' and outcome is not null and difficulty is not null
group by 1
order by 1;
