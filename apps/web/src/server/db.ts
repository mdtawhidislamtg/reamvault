import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { hashSecret } from './security';

let cachedDb: DatabaseSync | null = null;
let cachedPath: string | null = null;

function resolveDbPath(): string {
  const envPath = process.env.LOCAL_DB_PATH;
  if (envPath === ':memory:') return ':memory:';
  return path.resolve(process.cwd(), envPath || './data/docscanner.db');
}

export function getDb(): DatabaseSync {
  const dbPath = resolveDbPath();
  if (cachedDb && cachedPath === dbPath) return cachedDb;
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');
  migrateSqlite(db);
  seedDatabaseIfEmpty(db);
  cachedDb = db;
  cachedPath = dbPath;
  return db;
}

export function resetDbForTests(): void {
  if (cachedDb) {
    cachedDb.close();
    cachedDb = null;
    cachedPath = null;
  }
}

export function migrateSqlite(db: DatabaseSync): void {
  db.exec(`
    create table if not exists users (
      id text primary key,
      email text not null unique,
      password_hash text not null,
      email_verified integer not null default 0,
      display_name text not null,
      default_email_self text,
      storage_used_bytes integer not null default 0,
      preferences_json text not null default '{}',
      app_lock_enabled integer not null default 0,
      app_lock_pin_hash text,
      created_at text not null,
      updated_at text not null
    );

    create table if not exists user_sessions (
      id text primary key,
      user_id text not null references users(id) on delete cascade,
      expires_at text not null,
      created_at text not null
    );
    create index if not exists idx_user_sessions_user_id on user_sessions(user_id);

    create table if not exists auth_tokens (
      id text primary key,
      user_id text not null references users(id) on delete cascade,
      token_hash text not null unique,
      purpose text not null check (purpose in ('verify_email','password_reset','magic_link')),
      expires_at text not null,
      used_at text,
      created_at text not null
    );
    create index if not exists idx_auth_tokens_user on auth_tokens(user_id);

    create table if not exists folders (
      id text primary key,
      user_id text not null references users(id) on delete cascade,
      parent_id text references folders(id) on delete cascade,
      original_parent_id text references folders(id) on delete set null,
      name text not null,
      is_locked integer not null default 0,
      lock_pin_hash text,
      is_trashed integer not null default 0,
      trashed_at text,
      created_at text not null,
      updated_at text not null
    );
    create index if not exists idx_folders_user_id on folders(user_id);

    create table if not exists documents (
      id text primary key,
      user_id text not null references users(id) on delete cascade,
      folder_id text references folders(id) on delete set null,
      original_folder_id text references folders(id) on delete set null,
      title text not null,
      doc_type text not null default 'scan',
      source_format text not null default 'image',
      source_file_key text,
      page_count integer not null default 0,
      total_size_bytes integer not null default 0,
      is_password_protected integer not null default 0,
      pdf_password_hash text,
      pdf_settings_json text not null default '{}',
      sync_status text not null default 'synced',
      version integer not null default 1,
      is_trashed integer not null default 0,
      trashed_at text,
      created_at text not null,
      updated_at text not null
    );
    create index if not exists idx_documents_user_id on documents(user_id);
    create index if not exists idx_documents_folder_id on documents(folder_id);

    create table if not exists pages (
      id text primary key,
      document_id text not null references documents(id) on delete cascade,
      user_id text not null references users(id) on delete cascade,
      page_index integer not null,
      image_data_url text not null,
      raw_image_data_url text not null,
      crop_quad_json text not null,
      rotation_deg integer not null default 0,
      filter_mode text not null default 'magic_color',
      filter_params_json text not null default '{}',
      ai_enhancements_json text not null default '{}',
      width_px integer not null default 1240,
      height_px integer not null default 1754,
      size_bytes integer not null default 0,
      created_at text not null,
      updated_at text not null
    );
    create index if not exists idx_pages_doc_id on pages(document_id);

    create table if not exists annotation_layers (
      id text primary key,
      page_id text not null references pages(id) on delete cascade,
      user_id text not null references users(id) on delete cascade,
      layer_type text not null,
      payload_json text not null,
      z_index integer not null default 0,
      created_at text not null,
      updated_at text not null
    );

    create table if not exists signature_templates (
      id text primary key,
      user_id text not null references users(id) on delete cascade,
      name text not null,
      kind text not null,
      image_data_url text not null,
      source_type text not null,
      default_color text not null default '#111827',
      stroke_width real not null default 2.5,
      created_at text not null
    );

    create table if not exists page_signatures (
      id text primary key,
      page_id text not null references pages(id) on delete cascade,
      user_id text not null references users(id) on delete cascade,
      signature_template_id text references signature_templates(id) on delete set null,
      snapshot_image_data_url text not null,
      x_norm real not null,
      y_norm real not null,
      width_norm real not null,
      height_norm real not null,
      rotation_deg real not null default 0,
      applied_to_all_pages integer not null default 0,
      created_at text not null
    );

    create table if not exists ocr_results (
      id text primary key,
      page_id text not null unique references pages(id) on delete cascade,
      document_id text not null references documents(id) on delete cascade,
      user_id text not null references users(id) on delete cascade,
      engine text not null,
      languages_json text not null default '["en"]',
      raw_text text not null default '',
      structured_data_json text,
      translated_text_json text,
      status text not null default 'completed',
      updated_at text not null
    );
    create index if not exists idx_ocr_doc on ocr_results(document_id);

    create table if not exists tags (
      id text primary key,
      user_id text not null references users(id) on delete cascade,
      name text not null,
      color_hex text not null default '#2f5bea',
      created_at text not null,
      unique (user_id, name)
    );

    create table if not exists document_tags (
      document_id text not null references documents(id) on delete cascade,
      tag_id text not null references tags(id) on delete cascade,
      user_id text not null references users(id) on delete cascade,
      primary key (document_id, tag_id)
    );

    create table if not exists share_links (
      id text primary key,
      document_id text not null references documents(id) on delete cascade,
      user_id text not null references users(id) on delete cascade,
      token text not null unique,
      access_role text not null default 'view',
      password_hash text,
      expires_at text,
      is_revoked integer not null default 0,
      download_allowed integer not null default 1,
      view_count integer not null default 0,
      created_at text not null
    );

    create table if not exists shared_members (
      id text primary key,
      resource_type text not null check (resource_type in ('document','folder')),
      document_id text references documents(id) on delete cascade,
      folder_id text references folders(id) on delete cascade,
      user_id text not null references users(id) on delete cascade,
      member_user_id text references users(id) on delete cascade,
      invited_email text not null,
      role text not null check (role in ('viewer','commenter','editor')),
      status text not null default 'pending',
      created_at text not null
    );
    create index if not exists idx_shared_members_member on shared_members(member_user_id);

    create table if not exists page_comments (
      id text primary key,
      document_id text not null references documents(id) on delete cascade,
      page_id text references pages(id) on delete cascade,
      user_id text not null references users(id) on delete cascade,
      author_name text not null,
      body text not null,
      resolved integer not null default 0,
      created_at text not null
    );

    create table if not exists conversion_jobs (
      id text primary key,
      user_id text not null references users(id) on delete cascade,
      document_id text references documents(id) on delete set null,
      idempotency_key text,
      job_type text not null,
      input_summary text not null,
      status text not null,
      output_filename text not null,
      output_format text not null,
      output_file_key text,
      output_size_bytes integer not null default 0,
      result_preview text,
      error_message text,
      attempts integer not null default 1,
      created_at text not null,
      completed_at text,
      unique (user_id, idempotency_key)
    );

    create table if not exists cloud_connectors (
      id text primary key,
      user_id text not null references users(id) on delete cascade,
      provider text not null,
      encrypted_tokens text not null,
      auto_upload_enabled integer not null default 0,
      target_folder_path text not null default '/DocScanner',
      last_synced_at text,
      created_at text not null,
      unique (user_id, provider)
    );

    create table if not exists sync_operations (
      id text primary key,
      user_id text not null references users(id) on delete cascade,
      device_id text not null,
      client_op_id text not null,
      entity_type text not null,
      entity_id text not null,
      operation text not null,
      base_version integer not null,
      state text not null,
      created_at text not null,
      unique (user_id, device_id, client_op_id)
    );

    create table if not exists webhook_events (
      event_id text primary key,
      source text not null,
      processed_at text not null
    );

    create table if not exists dead_letter_jobs (
      id text primary key,
      job_id text not null,
      user_id text not null references users(id) on delete cascade,
      reason text not null,
      payload_json text not null,
      created_at text not null
    );

    create table if not exists email_outbox (
      id text primary key,
      user_id text references users(id) on delete set null,
      to_email text not null,
      subject text not null,
      delivery_mode text not null,
      provider_id text,
      created_at text not null
    );

    create table if not exists uploaded_files (
      object_key text primary key,
      user_id text references users(id) on delete cascade,
      filename text not null,
      mime_type text not null,
      size_bytes integer not null,
      is_ephemeral integer not null default 0,
      created_at text not null
    );
  `);
}

export function seedDatabaseIfEmpty(db: DatabaseSync): void {
  const row = db.prepare('select count(*) as cnt from users').get() as { cnt: number };
  if (row.cnt > 0) return;

  const now = '2026-11-26T09:00:00.000Z';
  const ownerId = 'u-owner-01';
  const prefs = JSON.stringify({
    wifi_only_sync: true,
    default_filter: 'magic_color',
    default_page_size: 'A4',
    default_ocr_langs: ['en'],
    naming_template: 'Scan_{YYYY-MM-DD}_{HHmmss}',
    auto_crop: true,
    auto_capture: false,
    capture_hd: true,
  });

  db.prepare(
    `insert into users (id, email, password_hash, email_verified, display_name, default_email_self, storage_used_bytes, preferences_json, app_lock_enabled, app_lock_pin_hash, created_at, updated_at)
     values (?, ?, ?, 1, ?, ?, ?, ?, 0, ?, ?, ?)`,
  ).run(
    ownerId,
    'workspace@docscanner.local',
    hashSecret('demo-password-123'),
    'Alex Rivera',
    'alex.rivera@docscanner.local',
    1940000,
    prefs,
    hashSecret('2468'),
    now,
    now,
  );

  db.prepare(
    `insert into folders (id, user_id, parent_id, original_parent_id, name, is_locked, is_trashed, trashed_at, created_at, updated_at)
     values (?, ?, null, null, ?, 0, 0, null, ?, ?),
            (?, ?, null, null, ?, 0, 0, null, ?, ?),
            (?, ?, null, null, ?, 1, 0, null, ?, ?)`,
  ).run(
    'fld-contracts', ownerId, 'Contracts & Legal', now, now,
    'fld-taxes', ownerId, '2026 Taxes & Receipts', now, now,
    'fld-ids', ownerId, 'Private Identity Vault', now, now,
  );

  db.prepare(
    `insert into documents (id, user_id, folder_id, original_folder_id, title, doc_type, source_format, page_count, total_size_bytes, is_password_protected, pdf_settings_json, sync_status, version, is_trashed, created_at, updated_at)
     values (?, ?, ?, null, ?, 'scan', 'image', 1, 980000, 0, ?, 'synced', 1, 0, ?, ?)`,
  ).run(
    'doc-contract-01',
    ownerId,
    'fld-contracts',
    'Master Services Agreement - Northwind Logistics',
    JSON.stringify({ page_size: 'A4', orientation: 'portrait', margin_mm: 10, show_page_numbers: true }),
    now,
    now,
  );

  const sampleSvg =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="595" height="842"><rect width="595" height="842" fill="#ffffff"/><text x="48" y="88" font-size="22" font-family="sans-serif">MASTER SERVICES AGREEMENT</text></svg>',
    );

  db.prepare(
    `insert into pages (id, document_id, user_id, page_index, image_data_url, raw_image_data_url, crop_quad_json, rotation_deg, filter_mode, width_px, height_px, size_bytes, created_at, updated_at)
     values (?, ?, ?, 0, ?, ?, ?, 0, 'magic_color', 1240, 1754, 980000, ?, ?)`,
  ).run(
    'pg-01',
    'doc-contract-01',
    ownerId,
    sampleSvg,
    sampleSvg,
    JSON.stringify([{ x: 0.04, y: 0.04 }, { x: 0.96, y: 0.04 }, { x: 0.96, y: 0.96 }, { x: 0.04, y: 0.96 }]),
    now,
    now,
  );

  db.prepare(
    `insert into ocr_results (id, page_id, document_id, user_id, engine, languages_json, raw_text, status, updated_at)
     values (?, ?, ?, ?, 'local_fast', '["en"]', ?, 'completed', ?)`,
  ).run(
    'ocr-01',
    'pg-01',
    'doc-contract-01',
    ownerId,
    'MASTER SERVICES AGREEMENT\nAgreement Ref: NW-2026-8841\nPayment Terms: Net 30 from invoice acceptance.',
    now,
  );

  db.prepare(`insert into tags (id, user_id, name, color_hex, created_at) values (?, ?, ?, ?, ?)`).run(
    'tag-contracts',
    ownerId,
    'Contracts',
    '#2f5bea',
    now,
  );
  db.prepare(`insert into document_tags (document_id, tag_id, user_id) values (?, ?, ?)`).run(
    'doc-contract-01',
    'tag-contracts',
    ownerId,
  );

  db.prepare(
    `insert into share_links (id, document_id, user_id, token, access_role, password_hash, expires_at, is_revoked, download_allowed, view_count, created_at)
     values (?, ?, ?, ?, 'view', null, '2026-12-31T23:59:59.000Z', 0, 1, 3, ?)`,
  ).run('lnk-01', 'doc-contract-01', ownerId, 'northwind-msa-2026', now);
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
}
