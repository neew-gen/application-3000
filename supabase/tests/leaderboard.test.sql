begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.sign_in(player uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', player, 'role', 'authenticated')::text, true)
$$;
create function pg_temp.result(changes jsonb default '{}') returns jsonb language sql as $$
  select '{"outcome": "finished", "winner": "player", "played_seconds": 90, "offer_seconds": 21.5, "first_offer_second": 8.2,
    "offer_pickups": 3, "rivals_burnt": 20, "burnouts": 4, "hits_taken": 30, "pauses": 1, "level": 3,
    "upgrades_offered": ["speed", "heal", "jump", "fire", "sick", "size"], "upgrades_taken": ["speed", "sick"],
    "skill_uses": {"spam": 4, "direct": 2}, "sound": "no_voices", "difficulty": 0.25}'::jsonb || changes
$$;
grant usage on schema extensions to anon, authenticated;

delete from players;
insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000002'), ('00000000-0000-0000-0000-000000000003');

set local role authenticated;
select pg_temp.sign_in('00000000-0000-0000-0000-000000000001');
select is((select status from take_nickname('x')), 'invalid', 'one letter is too short');
select is((select status from take_nickname('Seventeen_letters')), 'invalid', '17 letters are too long');
select is((select status from take_nickname('<b>Anna</b>')), 'invalid', 'markup is refused');
select is((select status from take_nickname('hr')), 'taken', 'the name of the HR is reserved');
select is((select status from take_nickname(' Анна 2000 ')), 'saved', 'spaces around are dropped');
select is((select status from take_nickname('Анна 2000')), 'saved', 'the same request again changes nothing');
select results_eq($$select * from take_nickname('Another')$$, $$values ('saved', 'Another')$$, 'the first change is allowed at once');
select results_eq($$select * from take_nickname('Анна 2000')$$, $$values ('too_soon', 'Another')$$, 'the next one only after a minute');
reset role;
update players set nickname_changed_at = now() - interval '61 seconds';
set local role authenticated;
select is((select status from take_nickname('Анна 2000')), 'saved', 'the old nickname is free again');
select pg_temp.sign_in('00000000-0000-0000-0000-000000000002');
select is((select status from take_nickname('анна 2000')), 'taken', 'letter case does not make a nickname free');
select is((select status from take_nickname('Boris')), 'saved', 'another player takes another nickname');

select throws_ok('select * from players', '42501', null, 'players cannot be read directly');
select throws_ok('insert into rounds (player_id, language, device) values (auth.uid(), ''en'', ''phone'')', '42501', null, 'rounds cannot be written directly');
select throws_ok('select * from round_logs', '42501', null, 'logs cannot be read');
select throws_ok('select * from private.leaderboard_places(''offers'', now(), 90::smallint)', '42501', null, 'the private schema is closed');

select throws_ok('select start_round(''en'', ''fridge'')', '23514', null, 'an unknown device is refused');
select throws_ok('select start_round(''en'', ''phone'', 60::smallint)', '23514', null, 'an unknown length of a round is refused');
select set_config('test.round', start_round('en', 'phone')::text, true);
select throws_ok(format('select finish_round(%L, %L, ''[]'')', current_setting('test.round'), pg_temp.result()),
  'round_not_accepted', 'a round cannot be finished right after its start');

reset role;
update rounds set started_at = now() - interval '91 seconds';
set local role authenticated;
select pg_temp.sign_in('00000000-0000-0000-0000-000000000001');
select throws_ok(format('select finish_round(%L, %L, ''[]'')', current_setting('test.round'), pg_temp.result()),
  'round_not_accepted', 'a round of another player is refused');
select pg_temp.sign_in('00000000-0000-0000-0000-000000000002');
select throws_ok(format('select finish_round(%L, %L, ''[]'')', current_setting('test.round'), pg_temp.result('{"played_seconds": 30}')),
  'round_not_accepted', 'a round is finished only at its end');
select throws_ok(format('select finish_round(%L, %L, ''[]'')', current_setting('test.round'), pg_temp.result('{"rivals_burnt": null}')),
  'round_not_accepted', 'a result without a score is refused');
select throws_ok(format('select finish_round(%L, %L, ''[]'')', current_setting('test.round'), pg_temp.result('{"offer_seconds": 95}')),
  '23514', null, 'the offer cannot be held longer than the round');
select throws_ok(format('select finish_round(%L, %L, ''[]'')', current_setting('test.round'), pg_temp.result('{"rivals_burnt": 5000}')),
  '23514', null, 'an impossible score is refused');
select throws_ok(format('select finish_round(%L, %L, ''[]'')', current_setting('test.round'), pg_temp.result('{"upgrades_taken": ["cheat"]}')),
  '23514', null, 'only offered upgrades can be taken');
select results_eq(format('select * from finish_round(%L, %L, ''[[1, "offer"]]'') order by ranking', current_setting('test.round'), pg_temp.result()),
  $$values ('burnt', 1::bigint), ('level', 1::bigint), ('offers', 1::bigint), ('seconds', 1::bigint)$$, 'the first result takes the first place everywhere');
select throws_ok(format('select finish_round(%L, %L, ''[]'')', current_setting('test.round'), pg_temp.result()),
  'round_not_accepted', 'a round is accepted once');

select pg_temp.sign_in('00000000-0000-0000-0000-000000000001');
select set_config('test.older', start_round('ru', 'computer')::text, true);
reset role;
update rounds set started_at = now() - interval '130 seconds' where id = current_setting('test.older')::uuid;
set local role authenticated;
select set_config('test.newer', start_round('ru', 'computer')::text, true);
select throws_ok(format('select finish_round(%L, %L, ''[]'')', current_setting('test.older'), pg_temp.result()),
  'round_not_accepted', 'rounds cannot be played in parallel');
select is_empty(format('select * from finish_round(%L, %L, ''[]'')', current_setting('test.older'),
  pg_temp.result('{"outcome": "left", "winner": null, "played_seconds": 12, "offer_seconds": 0, "first_offer_second": null, "rivals_burnt": 100}')),
  'a round that was left is saved without a place');
reset role;
update rounds set started_at = now() - interval '91 seconds' where id = current_setting('test.newer')::uuid;
set local role authenticated;
select results_eq(format('select * from finish_round(%L, %L, ''[]'') order by ranking', current_setting('test.newer'),
  pg_temp.result('{"winner": "hr", "rivals_burnt": 35, "offer_seconds": 10}')),
  $$values ('burnt', 1::bigint), ('level', 1::bigint), ('seconds', 2::bigint)$$, 'places differ, no offers means no place among offers');

select results_eq($$select * from get_leaderboard('burnt', 'week')$$,
  $$values (1::bigint, 'Анна 2000', 35::numeric, true), (2, 'Boris', 20, false)$$, 'the round that was left does not count');
reset role;
update players set nickname_changed_at = null;
set local role authenticated;
select is((select status from take_nickname('Анна 3000')), 'saved', 'a player with results changes the nickname');
select results_eq($$select nickname, score, is_you from get_leaderboard('burnt', 'week') limit 1$$, $$values ('Анна 3000', 35::numeric, true)$$, 'older rounds get the new nickname');
reset role;
update players set nickname = 'Анна 2000' where nickname = 'Анна 3000';
set local role authenticated;
select results_eq($$select nickname, score from get_leaderboard('seconds', 'week')$$, $$values ('Boris', 21.5::numeric), ('Анна 2000', 10)$$, 'the longest time with the offer in one round');
reset role;
insert into rounds (player_id, language, device, finished_at, outcome, winner, played_seconds, offer_seconds, rivals_burnt, level)
values ('00000000-0000-0000-0000-000000000001', 'ru', 'computer', now(), 'finished', 'bot', 90, 14.3, 7, 2);
set local role authenticated;
select results_eq($$select nickname, score, is_you from get_leaderboard('seconds_total', 'week')$$, $$values ('Анна 2000', 24.3::numeric, true), ('Boris', 21.5, false)$$, 'the time with the offer of all rounds together');
select results_eq($$select nickname, score from get_leaderboard('burnt_total', 'week')$$, $$values ('Анна 2000', 42::numeric), ('Boris', 20)$$, 'the burnt out of all rounds together, the round that was left does not count');
select results_eq($$select nickname, score from get_leaderboard('burnt', 'week')$$, $$values ('Анна 2000', 35::numeric), ('Boris', 20)$$, 'the best round is still a list of its own');
select is_empty($$select * from get_leaderboard('burnt_total', 'week', 180::smallint)$$, 'every length of a round has its own totals');
reset role;
delete from rounds where offer_seconds = 14.3::real;
set local role authenticated;
select results_eq('select * from get_bot_nicknames()', $$values ('Boris')$$, 'bots do not take your own nickname');

select set_config('test.long', start_round('ru', 'computer', 180::smallint)::text, true);
reset role;
update rounds set started_at = now() - interval '1 hour' where id <> current_setting('test.long')::uuid;
update rounds set started_at = now() - interval '181 seconds' where id = current_setting('test.long')::uuid;
set local role authenticated;
select throws_ok(format('select finish_round(%L, %L, ''[]'')', current_setting('test.long'), pg_temp.result()),
  'round_not_accepted', 'three minutes are not finished after a minute and a half');
select results_eq(format('select * from finish_round(%L, %L, ''[]'') order by ranking', current_setting('test.long'),
  pg_temp.result('{"played_seconds": 180, "rivals_burnt": 90}')),
  $$values ('burnt', 1::bigint), ('level', 1::bigint), ('offers', 1::bigint), ('seconds', 1::bigint)$$, 'a long round takes places among long rounds');
select results_eq($$select nickname, score from get_leaderboard('burnt', 'week', 180::smallint)$$, $$values ('Анна 2000', 90::numeric)$$, 'a long round has its own list');
select results_eq($$select nickname, score from get_leaderboard('burnt', 'week')$$, $$values ('Анна 2000', 35::numeric), ('Boris', 20)$$, 'and does not get into the short one');
reset role;
delete from rounds where round_seconds = 180;

reset role;
update rounds set finished_at = now() - interval '8 days' where player_id = '00000000-0000-0000-0000-000000000001' and outcome = 'finished';
set local role anon;
select set_config('request.jwt.claims', '{"role": "anon"}', true);
select results_eq($$select nickname, is_you from get_leaderboard('burnt', 'week')$$, $$values ('Boris', false)$$, 'a week is the last seven days');
select results_eq($$select nickname from get_leaderboard('burnt', 'all')$$, $$values ('Анна 2000'), ('Boris')$$, 'all time keeps older rounds');
select throws_ok('select start_round(''en'', ''computer'')', '42501', null, 'a guest cannot start a round');

reset role;
select results_eq($$select device, burnouts::int, pauses::int, level::int, upgrades_taken, skill_uses, sound, difficulty from rounds where winner = 'player'$$,
  $$values ('phone', 4, 1, 3, array['speed', 'sick'], '{"spam": 4, "direct": 2}'::jsonb, 'no_voices', 0.25::real)$$, 'the numbers for funnels are stored');
select is((select count(*)::int from cron.job where jobname = 'delete old round logs'), 1, 'old logs are deleted by schedule');
insert into rounds (player_id, language, device) select '00000000-0000-0000-0000-000000000002', 'en', 'phone' from generate_series(1, 300);
set local role authenticated;
select pg_temp.sign_in('00000000-0000-0000-0000-000000000002');
select throws_ok('select start_round(''en'', ''computer'')', 'too_many_rounds', 'a script cannot fill the database with rounds');

reset role;
insert into auth.users (id) select ('00000000-0000-0000-0001-00000000000' || number)::uuid from generate_series(1, 4) as numbers (number);
set local role authenticated;
select pg_temp.sign_in('00000000-0000-0000-0001-000000000001');
select results_eq($$select * from take_nickname('резюме_final_3', true)$$, $$values ('saved', 'резюме_final_3')$$, 'the first player gets a ready nickname as it is');
select pg_temp.sign_in('00000000-0000-0000-0001-000000000002');
select is((select status from take_nickname('резюме_final_3')), 'taken', 'a typed nickname gets no number');
select results_eq($$select * from take_nickname('резюме_final_3', true)$$, $$values ('saved', 'резюме_final_3 2')$$, 'the next one gets a number');
select results_eq($$select * from take_nickname('резюме_final_3', true)$$, $$values ('saved', 'резюме_final_3 2')$$, 'and keeps it');
select pg_temp.sign_in('00000000-0000-0000-0001-000000000003');
select is((select status from take_nickname('резюме_final_3 4')), 'saved', 'a number may be typed by hand');
select pg_temp.sign_in('00000000-0000-0000-0001-000000000004');
select results_eq($$select * from take_nickname('Резюме_final_3', true)$$, $$values ('saved', 'Резюме_final_3 3')$$, 'the first free number is given, letter case does not matter');
select * from finish();
rollback;
