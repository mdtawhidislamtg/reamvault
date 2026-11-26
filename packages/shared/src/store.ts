import { createSeedBundle, type AppSeedBundle } from './seed';
import type {
  AnnotationLayer,
  CloudConnector,
  ConversionJob,
  DocumentRecord,
  FilterMode,
  FilterParams,
  Folder,
  JobType,
  MemberRole,
  OCRResult,
  PageComment,
  PageRecord,
  PageSignature,
  PdfSettings,
  SharedMember,
  ShareLink,
  ShareRole,
  SignatureTemplate,
  SyncOperation,
  Tag,
  UserPreferences,
  UserProfile,
} from './types';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Clean-room local/fake Data Layer matching the exact signatures of /api/* in replica/architecture.md.
 * Swapped cleanly for Supabase/Postgres API calls in /replica-backend without changing UI code.
 */
export class DocScannerStore {
  private state: AppSeedBundle;
  private listeners = new Set<() => void>();

  constructor(initial?: AppSeedBundle) {
    this.state = initial ?? createSeedBundle();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    for (const fn of this.listeners) fn();
  }

  getSnapshot(): AppSeedBundle {
    return this.state;
  }

  getUser(): UserProfile {
    return this.state.user;
  }

  updatePreferences(patch: Partial<UserPreferences> & { app_lock_enabled?: boolean; app_lock_pin?: string; default_email_self?: string }): UserProfile {
    const { app_lock_enabled, app_lock_pin, default_email_self, ...prefPatch } = patch;
    this.state = {
      ...this.state,
      user: {
        ...this.state.user,
        app_lock_enabled: app_lock_enabled ?? this.state.user.app_lock_enabled,
        app_lock_pin: app_lock_pin ?? this.state.user.app_lock_pin,
        default_email_self: default_email_self ?? this.state.user.default_email_self,
        preferences: { ...this.state.user.preferences, ...prefPatch },
        updated_at: new Date().toISOString(),
      },
    };
    this.emit();
    return this.state.user;
  }

  listFolders(includeTrashed = false): Folder[] {
    return this.state.folders.filter((f) => (includeTrashed ? true : !f.is_trashed));
  }

  createFolder(name: string, parentId: string | null = null, isLocked = false): Folder {
    const trimmed = name.trim();
    if (!trimmed) throw new Error('Folder name is required');
    const now = new Date().toISOString();
    const folder: Folder = {
      id: makeId('fld'),
      user_id: this.state.user.id,
      parent_id: parentId,
      original_parent_id: parentId,
      name: trimmed,
      is_locked: isLocked,
      is_trashed: false,
      trashed_at: null,
      created_at: now,
      updated_at: now,
    };
    this.state = { ...this.state, folders: [folder, ...this.state.folders] };
    this.emit();
    return folder;
  }

  listTags(): Tag[] {
    return this.state.tags;
  }

  createTag(name: string, colorHex = '#2f5bea'): Tag {
    const trimmed = name.trim();
    if (!trimmed) throw new Error('Tag name cannot be empty');
    const existing = this.state.tags.find((t) => t.name.toLowerCase() === trimmed.toLowerCase());
    if (existing) return existing;
    const tag: Tag = {
      id: makeId('tag'),
      user_id: this.state.user.id,
      name: trimmed,
      color_hex: colorHex,
      created_at: new Date().toISOString(),
    };
    this.state = { ...this.state, tags: [...this.state.tags, tag] };
    this.emit();
    return tag;
  }

  toggleDocumentTag(documentId: string, tagId: string): DocumentRecord {
    const doc = this.getDocument(documentId);
    if (!doc) throw new Error('Document not found');
    const exists = doc.tag_ids.includes(tagId);
    const nextTagIds = exists ? doc.tag_ids.filter((t) => t !== tagId) : [...doc.tag_ids, tagId];
    return this.updateDocument(documentId, { tag_ids: nextTagIds });
  }

  listDocuments(opts?: { folderId?: string | null; trashed?: boolean; tagId?: string; query?: string }): DocumentRecord[] {
    const showTrash = Boolean(opts?.trashed);
    const q = opts?.query?.trim().toLowerCase() ?? '';
    return this.state.documents.filter((doc) => {
      if (doc.is_trashed !== showTrash) return false;
      if (opts?.folderId !== undefined && doc.folder_id !== opts.folderId) return false;
      if (opts?.tagId && !doc.tag_ids.includes(opts.tagId)) return false;
      if (q) {
        const titleHit = doc.title.toLowerCase().includes(q);
        const ocrHit = this.state.ocrResults.some(
          (o) => o.document_id === doc.id && o.raw_text.toLowerCase().includes(q),
        );
        const tagHit = doc.tag_ids.some((tid) =>
          this.state.tags.find((t) => t.id === tid)?.name.toLowerCase().includes(q),
        );
        return titleHit || ocrHit || tagHit;
      }
      return true;
    });
  }

  getDocument(id: string): DocumentRecord | undefined {
    return this.state.documents.find((d) => d.id === id);
  }

  getPagesForDocument(documentId: string): PageRecord[] {
    return this.state.pages
      .filter((p) => p.document_id === documentId)
      .sort((a, b) => a.page_index - b.page_index);
  }

  createDocument(input: {
    title: string;
    folder_id?: string | null;
    doc_type?: DocumentRecord['doc_type'];
    source_format?: DocumentRecord['source_format'];
    pages?: Array<{ image_data_url: string; filter_mode?: FilterMode }>;
  }): DocumentRecord {
    const now = new Date().toISOString();
    const docId = makeId('doc');
    const inputPages = input.pages ?? [];
    const newPages: PageRecord[] = inputPages.map((p, idx) => ({
      id: makeId('pg'),
      document_id: docId,
      user_id: this.state.user.id,
      page_index: idx,
      image_data_url: p.image_data_url,
      raw_image_data_url: p.image_data_url,
      crop_quad: [
        { x: 0.04, y: 0.04 },
        { x: 0.96, y: 0.04 },
        { x: 0.96, y: 0.96 },
        { x: 0.04, y: 0.96 },
      ],
      rotation_deg: 0,
      filter_mode: p.filter_mode ?? this.state.user.preferences.default_filter,
      filter_params: { brightness: 0, contrast: 8, detail: 4 },
      ai_enhancements: { remove_creases: false, remove_bleed: false, remove_fingers: false, remove_moire: false },
      width_px: 1240,
      height_px: 1754,
      size_bytes: 720_000,
      created_at: now,
      updated_at: now,
    }));

    const doc: DocumentRecord = {
      id: docId,
      user_id: this.state.user.id,
      folder_id: input.folder_id ?? null,
      original_folder_id: null,
      title: input.title.trim() || `Scan ${now.slice(0, 10)}`,
      doc_type: input.doc_type ?? 'scan',
      source_format: input.source_format ?? 'image',
      page_count: newPages.length,
      total_size_bytes: newPages.reduce((acc, p) => acc + p.size_bytes, 0),
      is_password_protected: false,
      pdf_settings: {
        page_size: this.state.user.preferences.default_page_size,
        orientation: 'portrait',
        margin_mm: 10,
        show_page_numbers: false,
      },
      sync_status: 'pending_upload',
      version: 1,
      is_trashed: false,
      trashed_at: null,
      tag_ids: [],
      created_at: now,
      updated_at: now,
    };

    const syncOp: SyncOperation = {
      id: makeId('sync'),
      device_id: 'web-local',
      client_op_id: makeId('op'),
      entity_type: 'document',
      entity_id: docId,
      operation: 'upsert',
      base_version: 1,
      state: 'pending',
      created_at: now,
    };

    this.state = {
      ...this.state,
      documents: [doc, ...this.state.documents],
      pages: [...this.state.pages, ...newPages],
      syncQueue: [syncOp, ...this.state.syncQueue],
      user: {
        ...this.state.user,
        storage_used_bytes: this.state.user.storage_used_bytes + doc.total_size_bytes,
      },
    };
    this.emit();
    return doc;
  }

  updateDocument(
    documentId: string,
    patch: Partial<Pick<DocumentRecord, 'title' | 'folder_id' | 'is_password_protected' | 'pdf_password' | 'pdf_settings' | 'tag_ids'>>,
  ): DocumentRecord {
    const now = new Date().toISOString();
    let updated: DocumentRecord | undefined;
    const docs = this.state.documents.map((d) => {
      if (d.id !== documentId) return d;
      updated = { ...d, ...patch, version: d.version + 1, updated_at: now };
      return updated;
    });
    if (!updated) throw new Error('Document not found');
    this.state = { ...this.state, documents: docs };
    this.emit();
    return updated;
  }

  updatePage(
    pageId: string,
    patch: Partial<Pick<PageRecord, 'crop_quad' | 'rotation_deg' | 'filter_mode' | 'filter_params' | 'ai_enhancements' | 'image_data_url'>>,
  ): PageRecord {
    const now = new Date().toISOString();
    let updated: PageRecord | undefined;
    const pages = this.state.pages.map((p) => {
      if (p.id !== pageId) return p;
      updated = { ...p, ...patch, updated_at: now };
      return updated;
    });
    if (!updated) throw new Error('Page not found');
    this.state = { ...this.state, pages };
    this.emit();
    return updated;
  }

  reorderPages(documentId: string, orderedPageIds: string[]): PageRecord[] {
    const indexMap = new Map(orderedPageIds.map((id, idx) => [id, idx]));
    const pages = this.state.pages.map((p) => {
      if (p.document_id !== documentId) return p;
      const nextIdx = indexMap.get(p.id);
      return nextIdx !== undefined ? { ...p, page_index: nextIdx, updated_at: new Date().toISOString() } : p;
    });
    this.state = { ...this.state, pages };
    this.emit();
    return this.getPagesForDocument(documentId);
  }

  batchUpdatePages(documentId: string, pageIds: string[], patch: { rotation_deg?: 0 | 90 | 180 | 270; filter_mode?: FilterMode; filter_params?: FilterParams }): void {
    const set = new Set(pageIds);
    const now = new Date().toISOString();
    this.state = {
      ...this.state,
      pages: this.state.pages.map((p) =>
        p.document_id === documentId && set.has(p.id) ? { ...p, ...patch, updated_at: now } : p,
      ),
    };
    this.emit();
  }

  trashDocument(documentId: string): void {
    const now = new Date().toISOString();
    this.state = {
      ...this.state,
      documents: this.state.documents.map((d) =>
        d.id === documentId
          ? { ...d, is_trashed: true, trashed_at: now, original_folder_id: d.folder_id, folder_id: null, updated_at: now }
          : d,
      ),
    };
    this.emit();
  }

  restoreDocument(documentId: string): void {
    const now = new Date().toISOString();
    this.state = {
      ...this.state,
      documents: this.state.documents.map((d) =>
        d.id === documentId
          ? { ...d, is_trashed: false, trashed_at: null, folder_id: d.original_folder_id, updated_at: now }
          : d,
      ),
    };
    this.emit();
  }

  purgeDocument(documentId: string): void {
    this.state = {
      ...this.state,
      documents: this.state.documents.filter((d) => d.id !== documentId),
      pages: this.state.pages.filter((p) => p.document_id !== documentId),
      ocrResults: this.state.ocrResults.filter((o) => o.document_id !== documentId),
    };
    this.emit();
  }

  getOcrForPage(pageId: string): OCRResult | undefined {
    return this.state.ocrResults.find((o) => o.page_id === pageId);
  }

  saveOcrResult(pageId: string, documentId: string, rawText: string, languages: string[] = ['en']): OCRResult {
    const now = new Date().toISOString();
    const existing = this.getOcrForPage(pageId);
    const result: OCRResult = existing
      ? { ...existing, raw_text: rawText, languages, status: 'completed', updated_at: now }
      : {
          id: makeId('ocr'),
          page_id: pageId,
          document_id: documentId,
          user_id: this.state.user.id,
          engine: 'local_fast',
          languages,
          raw_text: rawText,
          status: 'completed',
          updated_at: now,
        };
    this.state = {
      ...this.state,
      ocrResults: existing
        ? this.state.ocrResults.map((o) => (o.page_id === pageId ? result : o))
        : [result, ...this.state.ocrResults],
    };
    this.emit();
    return result;
  }

  listSignatures(): SignatureTemplate[] {
    return this.state.signatureTemplates;
  }

  createSignature(name: string, kind: 'signature' | 'stamp', imageDataUrl: string, sourceType: SignatureTemplate['source_type'] = 'drawn'): SignatureTemplate {
    const tpl: SignatureTemplate = {
      id: makeId('sig'),
      user_id: this.state.user.id,
      name: name.trim() || 'Signature',
      kind,
      image_data_url: imageDataUrl,
      source_type: sourceType,
      default_color: '#111827',
      stroke_width: 2.5,
      created_at: new Date().toISOString(),
    };
    this.state = { ...this.state, signatureTemplates: [tpl, ...this.state.signatureTemplates] };
    this.emit();
    return tpl;
  }

  placeSignature(pageId: string, documentId: string, templateId: string, applyAllPages: boolean): PageSignature[] {
    const tpl = this.state.signatureTemplates.find((s) => s.id === templateId);
    if (!tpl) throw new Error('Signature template not found');
    const targetPages = applyAllPages
      ? this.getPagesForDocument(documentId)
      : this.state.pages.filter((p) => p.id === pageId);
    const now = new Date().toISOString();
    const created: PageSignature[] = targetPages.map((p) => ({
      id: makeId('psig'),
      page_id: p.id,
      user_id: this.state.user.id,
      signature_template_id: tpl.id,
      snapshot_image_data_url: tpl.image_data_url,
      x_norm: 0.55,
      y_norm: 0.7,
      width_norm: 0.3,
      height_norm: 0.1,
      rotation_deg: 0,
      applied_to_all_pages: applyAllPages,
      created_at: now,
    }));
    this.state = { ...this.state, pageSignatures: [...this.state.pageSignatures, ...created] };
    this.emit();
    return created;
  }

  addAnnotation(pageId: string, layerType: AnnotationLayer['layer_type'], payload: Record<string, unknown>): AnnotationLayer {
    const now = new Date().toISOString();
    const layer: AnnotationLayer = {
      id: makeId('ann'),
      page_id: pageId,
      user_id: this.state.user.id,
      layer_type: layerType,
      payload,
      z_index: this.state.annotations.filter((a) => a.page_id === pageId).length + 1,
      created_at: now,
      updated_at: now,
    };
    this.state = { ...this.state, annotations: [...this.state.annotations, layer] };
    this.emit();
    return layer;
  }

  removeAnnotation(layerId: string): void {
    this.state = { ...this.state, annotations: this.state.annotations.filter((a) => a.id !== layerId) };
    this.emit();
  }

  createShareLink(documentId: string, opts: { role: ShareRole; password?: string; expiresAt?: string | null; downloadAllowed?: boolean }): ShareLink {
    const link: ShareLink = {
      id: makeId('lnk'),
      document_id: documentId,
      user_id: this.state.user.id,
      token: makeId('share'),
      access_role: opts.role,
      password: opts.password,
      expires_at: opts.expiresAt ?? null,
      is_revoked: false,
      download_allowed: opts.downloadAllowed ?? true,
      view_count: 0,
      created_at: new Date().toISOString(),
    };
    this.state = { ...this.state, shareLinks: [link, ...this.state.shareLinks] };
    this.emit();
    return link;
  }

  inviteCollaborator(resourceType: 'document' | 'folder', resourceId: string, email: string, role: MemberRole): SharedMember {
    const member: SharedMember = {
      id: makeId('mem'),
      resource_type: resourceType,
      document_id: resourceType === 'document' ? resourceId : null,
      folder_id: resourceType === 'folder' ? resourceId : null,
      user_id: this.state.user.id,
      invited_email: email.trim(),
      role,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    this.state = { ...this.state, sharedMembers: [member, ...this.state.sharedMembers] };
    this.emit();
    return member;
  }

  addComment(documentId: string, body: string, pageId: string | null = null): PageComment {
    const comment: PageComment = {
      id: makeId('cmt'),
      document_id: documentId,
      page_id: pageId,
      author_name: this.state.user.display_name,
      body: body.trim(),
      resolved: false,
      created_at: new Date().toISOString(),
    };
    this.state = { ...this.state, comments: [comment, ...this.state.comments] };
    this.emit();
    return comment;
  }

  enqueueJob(jobType: JobType, inputSummary: string, outputFilename: string, outputFormat: string, documentId: string | null = null, resultPreview?: string): ConversionJob {
    const now = new Date().toISOString();
    const job: ConversionJob = {
      id: makeId('job'),
      user_id: this.state.user.id,
      document_id: documentId,
      job_type: jobType,
      input_summary: inputSummary,
      status: 'completed',
      output_filename: outputFilename,
      output_format: outputFormat,
      output_size_bytes: 164_500,
      result_preview: resultPreview ?? `Completed ${jobType} (${outputFilename}) with zero watermarks.`,
      created_at: now,
      completed_at: now,
    };
    this.state = { ...this.state, jobs: [job, ...this.state.jobs] };
    this.emit();
    return job;
  }

  toggleConnector(provider: CloudConnector['provider'], connected: boolean, autoUpload: boolean): CloudConnector[] {
    const now = new Date().toISOString();
    this.state = {
      ...this.state,
      connectors: this.state.connectors.map((c) =>
        c.provider === provider
          ? { ...c, connected, auto_upload_enabled: autoUpload, last_synced_at: connected ? now : c.last_synced_at }
          : c,
      ),
    };
    this.emit();
    return this.state.connectors;
  }

  flushSyncQueue(): void {
    const now = new Date().toISOString();
    this.state = {
      ...this.state,
      documents: this.state.documents.map((d) => (d.sync_status === 'pending_upload' ? { ...d, sync_status: 'synced', updated_at: now } : d)),
      syncQueue: this.state.syncQueue.map((s) => ({ ...s, state: 'synced' })),
    };
    this.emit();
  }
}

export const defaultDocScannerStore = new DocScannerStore();
