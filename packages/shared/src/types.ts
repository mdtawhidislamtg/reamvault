// Clean-room domain contracts matching replica/schema.sql & replica/architecture.md

export type DocType = 'scan' | 'imported_pdf' | 'office_conversion' | 'id_composite' | 'collage';
export type SourceFormat = 'image' | 'pdf' | 'docx' | 'xlsx' | 'pptx' | 'txt';
export type SyncStatus = 'local_only' | 'pending_upload' | 'synced' | 'conflict';
export type FilterMode =
  | 'original'
  | 'lighten'
  | 'magic_color'
  | 'grayscale'
  | 'bw'
  | 'eco'
  | 'remove_shadow'
  | 'enhance'
  | 'super';
export type PageSize = 'A4' | 'Letter' | 'Legal' | 'A3' | 'A5';
export type Orientation = 'portrait' | 'landscape';
export type LayerType =
  | 'brush'
  | 'highlight'
  | 'redact'
  | 'text_box'
  | 'note'
  | 'stamp'
  | 'watermark'
  | 'anti_theft'
  | 'layout_edit';
export type ShareRole = 'view' | 'comment' | 'edit';
export type MemberRole = 'viewer' | 'commenter' | 'editor';
export type JobStatus = 'queued' | 'running' | 'completed' | 'failed';
export type JobType =
  | 'pdf_to_word'
  | 'pdf_to_excel'
  | 'pdf_to_ppt'
  | 'pdf_to_jpg'
  | 'pdf_to_long_image'
  | 'pdf_to_txt'
  | 'pdf_to_md'
  | 'img_to_word'
  | 'img_to_excel'
  | 'img_to_ppt'
  | 'office_to_pdf'
  | 'office_upgrade'
  | 'merge_pdf'
  | 'split_pdf'
  | 'extract_pdf'
  | 'compress_pdf'
  | 'pdf_watermark_add'
  | 'pdf_watermark_remove'
  | 'pdf_protect'
  | 'test_erase'
  | 'photo_restore'
  | 'formula_extract'
  | 'receipt_extract'
  | 'tamper_check'
  | 'ai_detect'
  | 'translate_layout';

export interface UserPreferences {
  wifi_only_sync: boolean;
  default_filter: FilterMode;
  default_page_size: PageSize;
  default_ocr_langs: string[];
  naming_template: string;
  auto_crop: boolean;
  auto_capture: boolean;
  capture_hd: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  default_email_self?: string;
  storage_used_bytes: number;
  app_lock_enabled: boolean;
  app_lock_pin?: string;
  preferences: UserPreferences;
  created_at: string;
  updated_at: string;
}

export interface Folder {
  id: string;
  user_id: string;
  parent_id: string | null;
  original_parent_id: string | null;
  name: string;
  is_locked: boolean;
  is_trashed: boolean;
  trashed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PdfSettings {
  page_size: PageSize;
  orientation: Orientation;
  margin_mm: number;
  show_page_numbers: boolean;
}

export interface DocumentRecord {
  id: string;
  user_id: string;
  folder_id: string | null;
  original_folder_id: string | null;
  title: string;
  doc_type: DocType;
  source_format: SourceFormat;
  page_count: number;
  total_size_bytes: number;
  is_password_protected: boolean;
  pdf_password?: string;
  pdf_settings: PdfSettings;
  sync_status: SyncStatus;
  version: number;
  is_trashed: boolean;
  trashed_at: string | null;
  tag_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface NormalizedPoint {
  x: number;
  y: number;
}

export interface FilterParams {
  brightness: number;
  contrast: number;
  detail: number;
}

export interface AiEnhancements {
  remove_creases: boolean;
  remove_bleed: boolean;
  remove_fingers: boolean;
  remove_moire: boolean;
}

export interface PageRecord {
  id: string;
  document_id: string;
  user_id: string;
  page_index: number;
  image_data_url: string;
  raw_image_data_url: string;
  crop_quad: [NormalizedPoint, NormalizedPoint, NormalizedPoint, NormalizedPoint];
  rotation_deg: 0 | 90 | 180 | 270;
  filter_mode: FilterMode;
  filter_params: FilterParams;
  ai_enhancements: AiEnhancements;
  width_px: number;
  height_px: number;
  size_bytes: number;
  created_at: string;
  updated_at: string;
}

export interface AnnotationLayer {
  id: string;
  page_id: string;
  user_id: string;
  layer_type: LayerType;
  payload: Record<string, unknown>;
  z_index: number;
  created_at: string;
  updated_at: string;
}

export interface SignatureTemplate {
  id: string;
  user_id: string;
  name: string;
  kind: 'signature' | 'stamp';
  image_data_url: string;
  source_type: 'drawn' | 'scanned_paper' | 'imported' | 'generated_stamp';
  default_color: string;
  stroke_width: number;
  created_at: string;
}

export interface PageSignature {
  id: string;
  page_id: string;
  user_id: string;
  signature_template_id: string | null;
  snapshot_image_data_url: string;
  x_norm: number;
  y_norm: number;
  width_norm: number;
  height_norm: number;
  rotation_deg: number;
  applied_to_all_pages: boolean;
  created_at: string;
}

export interface OCRResult {
  id: string;
  page_id: string;
  document_id: string;
  user_id: string;
  engine: 'local_fast' | 'cloud_precise' | 'byok_vision';
  languages: string[];
  raw_text: string;
  translated_text?: Record<string, string>;
  structured_data?: Record<string, unknown>;
  status: 'pending' | 'completed' | 'failed';
  updated_at: string;
}

export interface Tag {
  id: string;
  user_id: string;
  name: string;
  color_hex: string;
  created_at: string;
}

export interface ShareLink {
  id: string;
  document_id: string;
  user_id: string;
  token: string;
  access_role: ShareRole;
  password?: string;
  expires_at: string | null;
  is_revoked: boolean;
  download_allowed: boolean;
  view_count: number;
  created_at: string;
}

export interface SharedMember {
  id: string;
  resource_type: 'document' | 'folder';
  document_id: string | null;
  folder_id: string | null;
  user_id: string;
  invited_email: string;
  role: MemberRole;
  status: 'pending' | 'accepted' | 'revoked';
  created_at: string;
}

export interface PageComment {
  id: string;
  document_id: string;
  page_id: string | null;
  author_name: string;
  body: string;
  resolved: boolean;
  created_at: string;
}

export interface ConversionJob {
  id: string;
  user_id: string;
  document_id: string | null;
  job_type: JobType;
  input_summary: string;
  status: JobStatus;
  output_filename: string;
  output_format: string;
  output_size_bytes: number;
  result_preview?: string;
  error_message?: string;
  created_at: string;
  completed_at: string | null;
}

export interface CloudConnector {
  id: string;
  provider: 'google_drive' | 'dropbox' | 'onedrive' | 'box' | 'evernote';
  label: string;
  connected: boolean;
  auto_upload_enabled: boolean;
  target_folder_path: string;
  last_synced_at: string | null;
}

export interface SyncOperation {
  id: string;
  device_id: string;
  client_op_id: string;
  entity_type: string;
  entity_id: string;
  operation: 'upsert' | 'delete';
  base_version: number;
  state: 'pending' | 'synced' | 'conflict';
  created_at: string;
}
