alter table public.meeting_participants
  alter column user_id drop not null;

alter table public.meeting_participants
  add column if not exists guest_name text,
  add column if not exists guest_token_hash text;

alter table public.meeting_participants
  add constraint meeting_participants_identity_check
  check (
    (user_id is not null and guest_token_hash is null and guest_name is null)
    or
    (user_id is null and guest_token_hash is not null and guest_name is not null)
  );

alter table public.meeting_participants
  add constraint meeting_participants_guest_name_check
  check (guest_name is null or char_length(guest_name) between 1 and 60);

create unique index if not exists meeting_participants_guest_token_idx
  on public.meeting_participants(meeting_id, guest_token_hash)
  where guest_token_hash is not null;

create or replace function private.join_meeting_as_guest(p_room_code text, p_guest_name text, p_token_hash text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_meeting public.meetings%rowtype;
  v_count integer;
  v_name text := btrim(p_guest_name);
begin
  if v_name is null or char_length(v_name) < 1 or char_length(v_name) > 60 then
    raise exception 'Please enter a name between 1 and 60 characters.';
  end if;
  if p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'Invalid guest session. Please join again.';
  end if;
  select * into v_meeting from public.meetings where room_code = upper(trim(p_room_code)) for update;
  if not found then raise exception 'Meeting code not found.'; end if;
  if exists (select 1 from public.meeting_participants where meeting_id = v_meeting.id and guest_token_hash = p_token_hash) then return v_meeting.id; end if;
  if v_meeting.status <> 'open' then raise exception 'This meeting is closed.'; end if;
  select count(*) into v_count from public.meeting_participants where meeting_id = v_meeting.id;
  if v_count >= v_meeting.max_participants then raise exception 'This meeting is full.'; end if;
  insert into public.meeting_participants(meeting_id, user_id, guest_name, guest_token_hash, role)
  values(v_meeting.id, null, v_name, p_token_hash, 'participant');
  return v_meeting.id;
end;
$$;

create or replace function private.get_guest_meeting_details(p_room_code text, p_token_hash text)
returns table (id uuid, room_code text, host_id uuid, title text, status text, max_participants smallint, created_at timestamptz, participant_count bigint, guest_name text)
language sql security definer set search_path = '' as $$
  select m.id, m.room_code, m.host_id, m.title, m.status, m.max_participants,
    m.created_at,
    (select count(*) from public.meeting_participants mp where mp.meeting_id = m.id),
    mp.guest_name
  from public.meetings m
  join public.meeting_participants mp on mp.meeting_id = m.id
  where m.room_code = upper(trim(p_room_code))
    and mp.guest_token_hash = p_token_hash
    and p_token_hash ~ '^[a-f0-9]{64}$';
$$;

revoke all on function private.join_meeting_as_guest(text,text,text) from public, anon, authenticated;
revoke all on function private.get_guest_meeting_details(text,text) from public, anon, authenticated;
grant usage on schema private to anon, authenticated;
grant execute on function private.join_meeting_as_guest(text,text,text) to anon, authenticated;
grant execute on function private.get_guest_meeting_details(text,text) to anon, authenticated;

create or replace function public.join_meeting_as_guest(p_room_code text, p_guest_name text, p_token_hash text)
returns uuid language sql security invoker set search_path = '' as $$
  select private.join_meeting_as_guest(p_room_code, p_guest_name, p_token_hash);
$$;

create or replace function public.get_guest_meeting_details(p_room_code text, p_token_hash text)
returns table (id uuid, room_code text, host_id uuid, title text, status text, max_participants smallint, created_at timestamptz, participant_count bigint, guest_name text)
language sql security invoker set search_path = '' as $$
  select * from private.get_guest_meeting_details(p_room_code, p_token_hash);
$$;

revoke all on function public.join_meeting_as_guest(text,text,text) from public, anon, authenticated;
revoke all on function public.get_guest_meeting_details(text,text) from public, anon, authenticated;
grant execute on function public.join_meeting_as_guest(text,text,text) to anon, authenticated;
grant execute on function public.get_guest_meeting_details(text,text) to anon, authenticated;