create table public.communities (
    community_id uuid primary key default gen_random_uuid(),
    community_name text not null,
    community_interests text[] not null default '{}',
    event_id uuid not null references public.events (event_id)
);

create index communities_event_id_idx on public.communities (event_id);
