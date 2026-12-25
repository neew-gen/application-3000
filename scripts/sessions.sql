-- What people play like, for the balance. The last 14 days, only rounds played to the end count in the averages.
-- npm run sessions, or npm run sessions -- --remote for the published game.
with recent as (
  select * from public.rounds where started_at > now() - interval '14 days'
), played as (
  select * from recent where outcome = 'finished'
), slices as (
  select 0 as position, 'everybody' as slice, id from played
  union all select 1, 'device: ' || device, id from played
  union all select 2, 'language: ' || language, id from played
  union all select 3, 'first offer: ' || case
    when first_offer_second is null then 'never' when first_offer_second <= 12 then 'before 12 s'
    when first_offer_second <= 30 then '12 to 30 s' else 'after 30 s' end, id from played
  union all select 4, 'card: ' || card, id from played, unnest(upgrades_taken) as card
)
select
  slice,
  count(*) as rounds,
  count(distinct player_id) as players,
  round(100.0 * avg((winner = 'player')::int)) as "won, %",
  round(100 * avg(least(offer_seconds / played_seconds, 1))::numeric) as "with the offer, %",
  round(avg(rivals_burnt), 1) as burnt,
  round(avg(burnouts), 1) as burnouts,
  round(avg(level), 1) as level
from slices join played using (id)
group by position, slice
union all
select 'left before the end', count(*), count(distinct player_id), null, null, null, null, null from recent where outcome is distinct from 'finished'
order by rounds desc;
