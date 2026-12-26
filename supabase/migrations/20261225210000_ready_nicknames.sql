-- A nickname from the list of the game may be taken many times, every next player gets a number after it.
alter table public.players drop constraint players_nickname_check;
alter table public.players add constraint players_nickname_check check (nickname ~ '^[[:alnum:]_-]([[:alnum:] _-]{0,22}[[:alnum:]_-])$');

-- Empty until the first change, so a typo can be corrected at once.
alter table public.players add column nickname_changed_at timestamptz;

drop function public.take_nickname(text);
create function public.take_nickname(wanted text, numbered boolean default false)
returns table (status text, nickname text)
language plpgsql security definer set search_path = ''
as $$
declare
  trimmed text := btrim(wanted);
  candidate text := trimmed;
  current_nickname text;
  changed_at timestamptz;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;

  -- The game itself calls people by these names.
  if lower(trimmed) in ('hr', 'вы', 'you') then return query select 'taken', trimmed; return; end if;
  if not numbered and length(trimmed) > 16 then return query select 'invalid', trimmed; return; end if;

  select players.nickname, players.nickname_changed_at into current_nickname, changed_at
  from public.players where players.id = auth.uid();
  if current_nickname = trimmed or (numbered and regexp_replace(current_nickname, ' [0-9]+$', '') = trimmed) then
    return query select 'saved', current_nickname; return;
  end if;
  if changed_at > now() - interval '1 minute' then return query select 'too_soon', current_nickname; return; end if;

  -- Several tries: another player may take the same number a moment earlier.
  for attempt in 1..5 loop
    begin
      insert into public.players (id, nickname) values (auth.uid(), candidate)
      on conflict (id) do update set nickname = excluded.nickname, nickname_changed_at = now();
      return query select 'saved', candidate; return;
    exception
      when unique_violation then null;
    end;
    exit when not numbered;

    select trimmed || ' ' || min(numbers.number) into candidate
    from generate_series(2, 2 + (
      select count(*) from public.players where starts_with(lower(players.nickname), lower(trimmed) || ' ')
    )) as numbers (number)
    where not exists (select from public.players where lower(players.nickname) = lower(trimmed || ' ' || numbers.number));
  end loop;
  return query select 'taken', trimmed;
exception
  when check_violation then return query select 'invalid', trimmed;
end
$$;
revoke execute on function public.take_nickname from public, anon;
grant execute on function public.take_nickname to authenticated;
