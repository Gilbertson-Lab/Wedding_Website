-- Run once in the Supabase SQL Editor.

-- Song requests. Guests can read and add, nothing else.
create table public.song_requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  playlist text not null check (playlist in ('dinner', 'dance')),
  track_id text not null,
  title text not null,
  artist text not null,
  artwork_url text,
  track_url text,
  requested_by text not null default 'a guest',
  party_id text,
  unique (playlist, track_id)
);
alter table public.song_requests enable row level security;
create policy "guests read requests" on public.song_requests
  for select to anon using (true);
create policy "guests add requests" on public.song_requests
  for insert to anon
  with check (char_length(title) < 300 and char_length(requested_by) < 80);

-- RSVPs. One row per person per event. Guests can't read the table.
create table public.rsvps (
  party_id text not null,
  person text not null,
  event text not null check (event in ('wed', 'thu', 'fri', 'sat')),
  attending boolean not null,
  dietary text,
  updated_at timestamptz not null default now(),
  primary key (party_id, person, event)
);
alter table public.rsvps enable row level security;

-- Guests submit through this function. It replaces their party's earlier answers.
create or replace function public.submit_rsvp(p_party text, p_rows jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from rsvps where party_id = p_party;
  insert into rsvps (party_id, person, event, attending, dietary)
  select p_party,
         r->>'person',
         r->>'event',
         (r->>'attending')::boolean,
         nullif(trim(r->>'dietary'), '')
  from jsonb_array_elements(p_rows) as r;
end;
$$;
revoke execute on function public.submit_rsvp(text, jsonb) from public;
grant execute on function public.submit_rsvp(text, jsonb) to anon;
