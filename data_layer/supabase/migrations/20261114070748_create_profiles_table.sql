create table profiles(
    profile_id uuid primary key default gen_random_uuid(),
    picture_url text,
    resume jsonb
)