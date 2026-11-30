-- MeetX meeting rooms with authenticated, capacity-limited membership.
create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique
    check (room_code ~ '^[A-F0-9]{12}$'),
  host_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 80),
  status text not null default 'open'
    check (status in ('open', 'closed')),
  max_participants smallint not null default 10
    check (max_participants between 2 and 100),
  created_at timestamptz not null default now()
);

create table if not exists public.meeting_participants (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'participant'
    check (role in ('host', 'participant')),
  joined_at timestamptz not null default now(),
  unique (meeting_id, user_id)
);

create index if not exists meetings_host_id_idx
  on public.meetings(host_id);
create index if not exists meeting_participants_user_id_idx
  on public.meeting_participants(user_id);
create index if not exists meeting_participants_meeting_id_idx
  on public.meeting_participants(meeting_id);

alter table public.meetings enable row level security;
alter table public.meeting_participants enable row level security;

grant select, insert, update, delete on public.meetings to authenticated;
grant select on public.meeting_participants to authenticated;

drop policy if exists "Hosts can view their meetings" on public.meetings;
create policy "Hosts can view their meetings"
  on public.meetings for select to authenticated
  using (host_id = (select auth.uid()));

drop policy if exists "Authenticated users can create their own meetings" on public.meetings;
create policy "Authenticated users can create their own meetings"
  on public.meetings for insert to authenticated
  with check (host_id = (select auth.uid()));

drop policy if exists "Hosts can update their meetings" on public.meetings;
create policy "Hosts can update their meetings"
  on public.meetings for update to authenticated
  using (host_id = (select auth.uid()))
  with check (host_id = (select auth.uid()));

drop policy if exists "Hosts can delete their meetings" on public.meetings;
create policy "Hosts can delete their meetings"
  on public.meetings for delete to authenticated
  using (host_id = (select auth.uid()));

drop policy if exists "Users can view their own meeting membership and hosts can view room members" on public.meeting_participants;
create policy "Users can view their own meeting membership and hosts can view room members"
  on public.meeting_participants for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1
      from public.meetings m
      where m.id = meeting_id
        and m.host_id = (select auth.uid())
    )
  );

-- Automatically register the creator as the host.
create or replace function private.add_meeting_host_participant()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.meeting_participants (meeting_id, user_id, role)
  values (new.id, new.host_id, 'host')
  on conflict (meeting_id, user_id) do nothing;
  return new;
end;
$$;

revoke all on function private.add_meeting_host_participant() from public, anon, authenticated;

drop trigger if exists on_meeting_created_add_host on public.meetings;
create trigger on_meeting_created_add_host
  after insert on public.meetings
  for each row execute function private.add_meeting_host_participant();

-- The public RPC is callable only by authenticated users. It validates the
-- caller, room state and capacity before adding a participant.
create or replace function public.join_meeting_by_code(p_room_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_meeting public.meetings%rowtype;
  v_participant_count integer;
begin
  if v_user_id is null then
    raise exception 'Sign in is required to join a meeting.';
  end if;

  select *
    into v_meeting
    from public.meetings
   where room_code = upper(trim(p_room_code))
   for update;

  if not found then
    raise exception 'Meeting code not found.';
  end if;

  if exists (
    select 1 from public.meeting_participants
     where meeting_id = v_meeting.id and user_id = v_user_id
  ) then
    return v_meeting.id;
  end if;

  if v_meeting.status <> 'open' then
    raise exception 'This meeting is closed.';
  end if;

  select count(*) into v_participant_count
    from public.meeting_participants
   where meeting_id = v_meeting.id;

  if v_participant_count >= v_meeting.max_participants then
    raise exception 'This meeting is full.';
  end if;

  insert into public.meeting_participants (meeting_id, user_id, role)
  values (v_meeting.id, v_user_id, 'participant');

  return v_meeting.id;
end;
$$;

revoke all on function public.join_meeting_by_code(text) from public, anon, authenticated;
grant execute on function public.join_meeting_by_code(text) to authenticated;

-- Return room details only after the signed-in user is a member.
create or replace function public.get_meeting_details(p_room_code text)
returns table (
  id uuid,
  room_code text,
  host_id uuid,
  title text,
  status text,
  max_participants smallint,
  created_at timestamptz,
  participant_count bigint
)
language sql
security definer
set search_path = ''
as $$
  select
    m.id,
    m.room_code,
    m.host_id,
    m.title,
    m.status,
    m.max_participants,
    m.created_at,
    (select count(*) from public.meeting_participants mp where mp.meeting_id = m.id) as participant_count
  from public.meetings m
  where m.room_code = upper(trim(p_room_code))
    and auth.uid() is not null
    and exists (
      select 1
      from public.meeting_participants mp
      where mp.meeting_id = m.id
        and mp.user_id = auth.uid()
    );
$$;

revoke all on function public.get_meeting_details(text) from public, anon, authenticated;
grant execute on function public.get_meeting_details(text) to authenticated;
