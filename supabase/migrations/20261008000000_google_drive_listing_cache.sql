create table public.google_drive_listing_files (
  drive_id text not null,
  root_folder_id text not null default '',
  drive_file_id text not null,
  name text not null,
  mime_type text not null,
  web_view_link text,
  modified_time timestamptz,
  drive_version text,
  synced_at timestamptz not null default now(),
  primary key (drive_id, root_folder_id, drive_file_id)
);

create index google_drive_listing_files_scope_idx
  on public.google_drive_listing_files(drive_id, root_folder_id, synced_at desc);

alter table public.google_drive_listing_files enable row level security;
revoke all on public.google_drive_listing_files from public, anon, authenticated;
grant select on public.google_drive_listing_files to authenticated;
grant all on public.google_drive_listing_files to service_role;
create policy google_drive_listing_read on public.google_drive_listing_files
  for select to authenticated using ((select private.is_active_member()));

comment on table public.google_drive_listing_files is
  'Google Drive一覧の永続キャッシュ。本文やアクセストークンは保存しない。';
