-- Keep privileged room operations in the non-exposed private schema.
create or replace function private.join_meeting_by_code(p_room_code text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_meeting public.meetings%rowtype;
  v_participant_count integer;
begin
  if v_user_id is null then raise exception 'Sign in is required to join a meeting.'; end if;
  select * into v_meeting from public.meetings where room_code = upper(trim(p_room_code)) for update;
  if not found then raise exception 'Meeting code not found.'; end if;
  if exists (select 1 from public.meeting_participants where meeting_id = v_meeting.id and user_id = v_user_id) then return v_meeting.id; end if;
  if v_meeting.status <> 'open' then raise exception 'This meeting is closed.'; end if;
  select count(*) into v_participant_count from public.meeting_participants where meeting_id = v_meeting.id;
  if v_participant_count >= v_meeting.max_participants then raise exception 'This meeting is full.'; end if;
  insert into public.meeting_participants (meeting_id, user_id, role) values (v_meeting.id, v_user_id, 'participant');
  return v_meeting.id;
end;
$$;

create or replace function private.get_meeting_details(p_room_code text)
returns table (id uuid, room_code text, host_id uuid, title text, status text, max_participants smallint, created_at timestamptz, participant_count bigint)
language sql security definer set search_path = '' as $$
  select m.id, m.room_code, m.host_id, m.title, m.status, m.max_participants, m.created_at,
    (select count(*) from public.meeting_participants mp where mp.meeting_id = m.id) as participant_count
  from public.meetings m
  where m.room_code = upper(trim(p_room_code))
    and auth.uid() is not null
    and exists (select 1 from public.meeting_participants mp where mp.meeting_id = m.id and mp.user_id = auth.uid());
$$;

revoke all on function private.join_meeting_by_code(text) from public, anon, authenticated;
revoke all on function private.get_meeting_details(text) from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.join_meeting_by_code(text) to authenticated;
grant execute on function private.get_meeting_details(text) to authenticated;

create or replace function public.join_meeting_by_code(p_room_code text)
returns uuid language sql security invoker set search_path = '' as $$
  select private.join_meeting_by_code(p_room_code);
$$;

create or replace function public.get_meeting_details(p_room_code text)
returns table (id uuid, room_code text, host_id uuid, title text, status text, max_participants smallint, created_at timestamptz, participant_count bigint)
language sql security invoker set search_path = '' as $$
  select * from private.get_meeting_details(p_room_code);
$$;

revoke all on function public.join_meeting_by_code(text) from public, anon, authenticated;
revoke all on function public.get_meeting_details(text) from public, anon, authenticated;
grant execute on function public.join_meeting_by_code(text) to authenticated;
grant execute on function public.get_meeting_details(text) to authenticated;