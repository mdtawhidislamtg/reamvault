-- DocScanner Suite — PostgreSQL Schema (Migration 0001)
-- Compatible with PostgreSQL 15+ (Supabase or standalone Postgres).
-- Access rules: Row Level Security (RLS) enabled on all user-owned tables,
-- paired with explicit data-layer authorization checks for shared folders/links.
-- Note: Zero billing/subscription/payment tables by design (100% free & unlimited).

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- Helper returning the authenticated user UUID from either Supabase JWT claims
-- or an explicit transaction-local setting (app.current_user_id).
create or replace function app_current_user_id()
returns uuid
language sql
stable
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    nullif(current_setting('app.current_user_id', true), '')
  )::uuid;
$$;

-- Shared trigger to maintain updated_at in UTC on every row update.
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. USERS -------------------------------------------------------------------
create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  display_name text not null check (length(trim(display_name)) > 0),
  avatar_url text,
  default_email_self text,
  storage_used_bytes bigint not null default 0 check (storage_used_bytes >= 0),
  preferences jsonb not null default '{
    "wifi_only_sync": true,
    "default_filter": "magic_color",
    "default_page_size": "A4",
    "default_ocr_langs": ["en"],
    "naming_template": "Scan_{YYYY-MM-DD}_{HHmmss}",
    "auto_crop": true,
    "auto_capture": false,
    "capture_hd": true
  }'::jsonb,
  app_lock_enabled boolean not null default false,
  app_lock_pin_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index users_email_lower_uq on users (lower(email));
create trigger trg_users_updated_at before update on users
  for each row execute function set_updated_at();

-- 2. FOLDERS -----------------------------------------------------------------
create table folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  parent_id uuid references folders(id) on delete cascade,
  original_parent_id uuid references folders(id) on delete set null,
  name text not null check (length(trim(name)) > 0),
  is_locked boolean not null default false,
  lock_pin_hash text,
  is_trashed boolean not null default false,
  trashed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint folders_no_self_parent check (parent_id is null or parent_id <> id)
);

create index idx_folders_user_id on folders (user_id);
create index idx_folders_parent_id on folders (parent_id);
create index idx_folders_original_parent_id on folders (original_parent_id);
create index idx_folders_user_active_sort on folders (user_id, is_trashed, updated_at desc);
create unique index uq_folders_active_sibling_name
  on folders (user_id, coalesce(parent_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(name))
  where is_trashed = false;

create trigger trg_folders_updated_at before update on folders
  for each row execute function set_updated_at();

-- 3. DOCUMENTS ---------------------------------------------------------------
create table documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  folder_id uuid references folders(id) on delete set null,
  original_folder_id uuid references folders(id) on delete set null,
  title text not null check (length(trim(title)) > 0),
  doc_type text not null default 'scan'
    check (doc_type in ('scan','imported_pdf','office_conversion','id_composite','collage')),
  source_format text not null default 'image'
    check (source_format in ('image','pdf','docx','xlsx','pptx','txt')),
  source_file_key text,
  page_count integer not null default 0 check (page_count >= 0),
  total_size_bytes bigint not null default 0 check (total_size_bytes >= 0),
  is_password_protected boolean not null default false,
  pdf_password_hash text,
  pdf_settings jsonb not null default '{
    "page_size": "A4",
    "orientation": "portrait",
    "margin_mm": 10,
    "show_page_numbers": false
  }'::jsonb,
  sync_status text not null default 'synced'
    check (sync_status in ('local_only','pending_upload','synced','conflict')),
  version integer not null default 1 check (version >= 1),
  is_trashed boolean not null default false,
  trashed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_documents_user_id on documents (user_id);
create index idx_documents_folder_id on documents (folder_id);
create index idx_documents_original_folder_id on documents (original_folder_id);
create index idx_documents_user_active_updated on documents (user_id, is_trashed, updated_at desc);
create index idx_documents_user_type on documents (user_id, doc_type);
create index idx_documents_title_trgm on documents using gin (title gin_trgm_ops);

create trigger trg_documents_updated_at before update on documents
  for each row execute function set_updated_at();

-- 4. PAGES -------------------------------------------------------------------
create table pages (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  page_index integer not null check (page_index >= 0),
  raw_image_key text not null,
  cropped_image_key text,
  enhanced_image_key text,
  crop_quad jsonb not null default '[[0,0],[1,0],[1,1],[0,1]]'::jsonb,
  rotation_deg smallint not null default 0 check (rotation_deg in (0, 90, 180, 270)),
  filter_mode text not null default 'magic_color'
    check (filter_mode in ('original','lighten','magic_color','grayscale','bw','eco','remove_shadow','enhance','super')),
  filter_params jsonb not null default '{"brightness":0,"contrast":0,"detail":0}'::jsonb,
  ai_enhancements jsonb not null default '{"remove_creases":false,"remove_bleed":false,"remove_fingers":false,"remove_moire":false}'::jsonb,
  retake_parent_page_id uuid references pages(id) on delete set null,
  width_px integer not null check (width_px > 0),
  height_px integer not null check (height_px > 0),
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Deferrable uniqueness prevents duplicate page positions while enabling atomic drag-reorder.
  constraint uq_pages_doc_index unique (document_id, page_index) deferrable initially deferred
);

create index idx_pages_document_id on pages (document_id);
create index idx_pages_user_id on pages (user_id);
create index idx_pages_retake_parent on pages (retake_parent_page_id);

create trigger trg_pages_updated_at before update on pages
  for each row execute function set_updated_at();

-- 5. ANNOTATION LAYERS -------------------------------------------------------
create table annotation_layers (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references pages(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  created_by uuid references users(id) on delete set null,
  layer_type text not null
    check (layer_type in ('brush','highlight','redact','text_box','note','stamp','watermark','anti_theft','layout_edit')),
  payload jsonb not null,
  z_index integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_annotations_page_z on annotation_layers (page_id, z_index);
create index idx_annotations_user_id on annotation_layers (user_id);
create index idx_annotations_created_by on annotation_layers (created_by);

create trigger trg_annotations_updated_at before update on annotation_layers
  for each row execute function set_updated_at();

-- 6. SIGNATURE TEMPLATES -----------------------------------------------------
create table signature_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  kind text not null check (kind in ('signature','stamp')),
  image_key text not null,
  source_type text not null check (source_type in ('drawn','scanned_paper','imported','generated_stamp')),
  default_color text not null default '#111827',
  stroke_width numeric(4,2) not null default 2.00 check (stroke_width > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_sig_templates_user_kind on signature_templates (user_id, kind, created_at desc);

create trigger trg_sig_templates_updated_at before update on signature_templates
  for each row execute function set_updated_at();

-- 7. PAGE SIGNATURES ---------------------------------------------------------
create table page_signatures (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references pages(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  signature_template_id uuid references signature_templates(id) on delete set null,
  snapshot_image_key text not null,
  x_norm numeric(6,5) not null check (x_norm >= 0 and x_norm <= 1),
  y_norm numeric(6,5) not null check (y_norm >= 0 and y_norm <= 1),
  width_norm numeric(6,5) not null check (width_norm > 0 and width_norm <= 1),
  height_norm numeric(6,5) not null check (height_norm > 0 and height_norm <= 1),
  rotation_deg numeric(6,2) not null default 0,
  applied_to_all_pages boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_page_signatures_page_id on page_signatures (page_id);
create index idx_page_signatures_user_id on page_signatures (user_id);
create index idx_page_signatures_template_id on page_signatures (signature_template_id);

create trigger trg_page_signatures_updated_at before update on page_signatures
  for each row execute function set_updated_at();

-- 8. OCR RESULTS -------------------------------------------------------------
create table ocr_results (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null unique references pages(id) on delete cascade,
  document_id uuid not null references documents(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  engine text not null check (engine in ('local_fast','cloud_precise','byok_vision')),
  languages text[] not null default array['en'],
  raw_text text not null default '',
  search_vector tsvector generated always as (to_tsvector('simple', coalesce(raw_text, ''))) stored,
  layout_blocks jsonb not null default '[]'::jsonb,
  structured_data jsonb,
  translated_text jsonb,
  status text not null default 'pending' check (status in ('pending','completed','failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_ocr_results_document_id on ocr_results (document_id);
create index idx_ocr_results_user_status on ocr_results (user_id, status);
create index idx_ocr_results_search_gin on ocr_results using gin (search_vector);

create trigger trg_ocr_results_updated_at before update on ocr_results
  for each row execute function set_updated_at();

-- 9. TAGS & 10. DOCUMENT TAGS ------------------------------------------------
create table tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  color_hex text not null default '#0F766E' check (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_tags_user_id on tags (user_id);
create unique index uq_tags_user_name_lower on tags (user_id, lower(name));

create trigger trg_tags_updated_at before update on tags
  for each row execute function set_updated_at();

create table document_tags (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  tag_id uuid not null references tags(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_document_tags unique (document_id, tag_id)
);

create index idx_document_tags_document_id on document_tags (document_id);
create index idx_document_tags_tag_id on document_tags (tag_id);
create index idx_document_tags_user_id on document_tags (user_id);

create trigger trg_document_tags_updated_at before update on document_tags
  for each row execute function set_updated_at();

-- 11. SHARE LINKS ------------------------------------------------------------
create table share_links (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  token text not null unique,
  access_role text not null default 'view' check (access_role in ('view','comment','edit')),
  password_hash text,
  expires_at timestamptz,
  is_revoked boolean not null default false,
  download_allowed boolean not null default true,
  view_count integer not null default 0 check (view_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_share_links_document_id on share_links (document_id);
create index idx_share_links_user_id on share_links (user_id);
create index idx_share_links_expires_at on share_links (expires_at) where is_revoked = false;

create trigger trg_share_links_updated_at before update on share_links
  for each row execute function set_updated_at();

-- 12. SHARED MEMBERS ---------------------------------------------------------
create table shared_members (
  id uuid primary key default gen_random_uuid(),
  resource_type text not null check (resource_type in ('document','folder')),
  document_id uuid references documents(id) on delete cascade,
  folder_id uuid references folders(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  member_user_id uuid references users(id) on delete cascade,
  invited_email text not null,
  role text not null check (role in ('viewer','commenter','editor')),
  invited_by uuid references users(id) on delete set null,
  status text not null default 'pending' check (status in ('pending','accepted','revoked')),
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Enforce polymorphic target integrity in the database.
  constraint chk_shared_members_target check (
    (resource_type = 'document' and document_id is not null and folder_id is null) or
    (resource_type = 'folder' and folder_id is not null and document_id is null)
  )
);

create index idx_shared_members_user_id on shared_members (user_id);
create index idx_shared_members_member_user_id on shared_members (member_user_id);
create index idx_shared_members_document_id on shared_members (document_id);
create index idx_shared_members_folder_id on shared_members (folder_id);
create index idx_shared_members_invited_by on shared_members (invited_by);
create unique index uq_shared_members_doc_email
  on shared_members (document_id, lower(invited_email))
  where document_id is not null and status <> 'revoked';
create unique index uq_shared_members_folder_email
  on shared_members (folder_id, lower(invited_email))
  where folder_id is not null and status <> 'revoked';

create trigger trg_shared_members_updated_at before update on shared_members
  for each row execute function set_updated_at();

-- 13. PAGE COMMENTS ----------------------------------------------------------
create table page_comments (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references documents(id) on delete cascade,
  page_id uuid references pages(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  body text not null check (length(trim(body)) > 0),
  anchor_xy jsonb,
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_page_comments_doc_created on page_comments (document_id, created_at desc);
create index idx_page_comments_page_id on page_comments (page_id);
create index idx_page_comments_user_id on page_comments (user_id);

create trigger trg_page_comments_updated_at before update on page_comments
  for each row execute function set_updated_at();

-- 14. CONVERSION & AI JOBS ---------------------------------------------------
create table conversion_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  document_id uuid references documents(id) on delete set null,
  idempotency_key text,
  job_type text not null check (job_type in (
    'pdf_to_word','pdf_to_excel','pdf_to_ppt','pdf_to_jpg','pdf_to_long_image',
    'pdf_to_txt','pdf_to_md','img_to_word','img_to_excel','img_to_ppt',
    'office_to_pdf','office_upgrade','merge_pdf','split_pdf','extract_pdf',
    'compress_pdf','pdf_watermark_add','pdf_watermark_remove','pdf_protect',
    'test_erase','photo_restore','formula_extract','receipt_extract',
    'tamper_check','ai_detect','translate_layout'
  )),
  input_refs jsonb not null,
  options jsonb not null default '{}'::jsonb,
  status text not null default 'queued' check (status in ('queued','running','completed','failed')),
  output_file_key text,
  output_format text,
  output_size_bytes bigint check (output_size_bytes is null or output_size_bytes >= 0),
  result_payload jsonb,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create index idx_conversion_jobs_user_created on conversion_jobs (user_id, created_at desc);
create index idx_conversion_jobs_document_id on conversion_jobs (document_id);
create index idx_conversion_jobs_status on conversion_jobs (status);
create unique index uq_conversion_jobs_idempotency
  on conversion_jobs (user_id, idempotency_key)
  where idempotency_key is not null;

create trigger trg_conversion_jobs_updated_at before update on conversion_jobs
  for each row execute function set_updated_at();

-- 15. CLOUD CONNECTORS -------------------------------------------------------
create table cloud_connectors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  provider text not null check (provider in ('google_drive','dropbox','onedrive','box','evernote')),
  encrypted_tokens text not null,
  auto_upload_enabled boolean not null default false,
  target_folder_path text not null default '/DocScanner',
  filter_tag_ids uuid[] not null default array[]::uuid[],
  status text not null default 'active' check (status in ('active','revoked','error')),
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_cloud_connectors_user_provider unique (user_id, provider)
);

create index idx_cloud_connectors_user_id on cloud_connectors (user_id);

create trigger trg_cloud_connectors_updated_at before update on cloud_connectors
  for each row execute function set_updated_at();

-- 16. SYNC OPERATIONS (OFFLINE REPLAY & IDEMPOTENCY) -------------------------
create table sync_operations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  device_id text not null,
  client_op_id text not null,
  entity_type text not null check (entity_type in (
    'folder','document','page','annotation_layer','signature_template',
    'page_signature','tag','document_tag','page_comment'
  )),
  entity_id uuid not null,
  operation text not null check (operation in ('upsert','delete')),
  base_version integer not null check (base_version >= 0),
  server_version integer,
  payload_hash text not null,
  state text not null default 'synced' check (state in ('pending','synced','conflict')),
  conflict_detail jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Guarantees idempotent offline queue replay across mobile retries.
  constraint uq_sync_operations_client_op unique (user_id, device_id, client_op_id)
);

create index idx_sync_operations_user_created on sync_operations (user_id, created_at desc);
create index idx_sync_operations_entity on sync_operations (user_id, entity_type, entity_id);
create index idx_sync_operations_state on sync_operations (state);

create trigger trg_sync_operations_updated_at before update on sync_operations
  for each row execute function set_updated_at();

-- ROW LEVEL SECURITY (RLS) ---------------------------------------------------
alter table users enable row level security;
alter table folders enable row level security;
alter table documents enable row level security;
alter table pages enable row level security;
alter table annotation_layers enable row level security;
alter table signature_templates enable row level security;
alter table page_signatures enable row level security;
alter table ocr_results enable row level security;
alter table tags enable row level security;
alter table document_tags enable row level security;
alter table share_links enable row level security;
alter table shared_members enable row level security;
alter table page_comments enable row level security;
alter table conversion_jobs enable row level security;
alter table cloud_connectors enable row level security;
alter table sync_operations enable row level security;

create policy users_self_all on users
  using (id = app_current_user_id())
  with check (id = app_current_user_id());

create policy folders_owner_or_shared on folders
  for select using (
    user_id = app_current_user_id()
    or exists (
      select 1 from shared_members sm
      where sm.folder_id = folders.id
        and sm.member_user_id = app_current_user_id()
        and sm.status = 'accepted'
    )
  );
create policy folders_owner_write on folders
  for all using (user_id = app_current_user_id())
  with check (user_id = app_current_user_id());

create policy documents_owner_or_shared_select on documents
  for select using (
    user_id = app_current_user_id()
    or exists (
      select 1 from shared_members sm
      where sm.member_user_id = app_current_user_id()
        and sm.status = 'accepted'
        and (sm.document_id = documents.id or sm.folder_id = documents.folder_id)
    )
  );
create policy documents_owner_write on documents
  for all using (user_id = app_current_user_id())
  with check (user_id = app_current_user_id());

create policy pages_owner_or_shared_select on pages
  for select using (
    user_id = app_current_user_id()
    or exists (
      select 1 from documents d
      join shared_members sm on (sm.document_id = d.id or sm.folder_id = d.folder_id)
      where d.id = pages.document_id
        and sm.member_user_id = app_current_user_id()
        and sm.status = 'accepted'
    )
  );
create policy pages_owner_write on pages
  for all using (user_id = app_current_user_id())
  with check (user_id = app_current_user_id());

create policy annotations_owner_all on annotation_layers
  using (user_id = app_current_user_id() or created_by = app_current_user_id())
  with check (user_id = app_current_user_id() or created_by = app_current_user_id());

create policy sig_templates_owner_all on signature_templates
  using (user_id = app_current_user_id())
  with check (user_id = app_current_user_id());

create policy page_signatures_owner_all on page_signatures
  using (user_id = app_current_user_id())
  with check (user_id = app_current_user_id());

create policy ocr_results_owner_all on ocr_results
  using (user_id = app_current_user_id())
  with check (user_id = app_current_user_id());

create policy tags_owner_all on tags
  using (user_id = app_current_user_id())
  with check (user_id = app_current_user_id());

create policy document_tags_owner_all on document_tags
  using (user_id = app_current_user_id())
  with check (user_id = app_current_user_id());

create policy share_links_owner_all on share_links
  using (user_id = app_current_user_id())
  with check (user_id = app_current_user_id());

create policy shared_members_owner_or_member on shared_members
  for select using (user_id = app_current_user_id() or member_user_id = app_current_user_id());
create policy shared_members_owner_write on shared_members
  for all using (user_id = app_current_user_id())
  with check (user_id = app_current_user_id());

create policy page_comments_owner_or_shared on page_comments
  using (
    user_id = app_current_user_id()
    or exists (
      select 1 from documents d
      where d.id = page_comments.document_id
        and (
          d.user_id = app_current_user_id()
          or exists (
            select 1 from shared_members sm
            where sm.member_user_id = app_current_user_id()
              and sm.status = 'accepted'
              and (sm.document_id = d.id or sm.folder_id = d.folder_id)
          )
        )
    )
  )
  with check (user_id = app_current_user_id());

create policy conversion_jobs_owner_all on conversion_jobs
  using (user_id = app_current_user_id())
  with check (user_id = app_current_user_id());

create policy cloud_connectors_owner_all on cloud_connectors
  using (user_id = app_current_user_id())
  with check (user_id = app_current_user_id());

create policy sync_operations_owner_all on sync_operations
  using (user_id = app_current_user_id())
  with check (user_id = app_current_user_id());
