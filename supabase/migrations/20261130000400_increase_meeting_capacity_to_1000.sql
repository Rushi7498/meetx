alter table public.meetings
  drop constraint if exists meetings_max_participants_check;

alter table public.meetings
  add constraint meetings_max_participants_check
  check (max_participants between 2 and 1000);
