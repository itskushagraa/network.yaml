create table public.events (
    event_id uuid primary key default gen_random_uuid(),
    event_name text not null,
    event_date date not null,
    event_location text,
    event_description text,
    rsvp_deadline timestamptz,
    event_start_time timestamptz not null,
    event_end_time timestamptz not null,
    constraint events_end_after_start check (event_end_time > event_start_time)
);
