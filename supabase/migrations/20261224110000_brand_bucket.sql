-- A public bucket for pictures in emails (the hopping Scooch logo), since the
-- sign-in code email that Supabase Auth sends can only link to images.
insert into storage.buckets (id, name, public, allowed_mime_types, file_size_limit)
values ('brand', 'brand', true, array['image/gif', 'image/png'], 1048576)
on conflict (id) do nothing;
