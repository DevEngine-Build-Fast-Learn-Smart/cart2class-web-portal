-- Public storage bucket for Admin-uploaded app background music tracks
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'app-audio',
  'app-audio',
  true,
  15728640,
  array[
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'audio/wave',
    'audio/mp4',
    'audio/x-m4a',
    'audio/aac',
    'audio/ogg'
  ]
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 15728640,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "app_audio_public_read" on storage.objects;
create policy "app_audio_public_read"
  on storage.objects
  for select
  using (bucket_id = 'app-audio');
