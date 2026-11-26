import type {
  AnnotationLayer,
  CloudConnector,
  ConversionJob,
  DocumentRecord,
  Folder,
  OCRResult,
  PageComment,
  PageRecord,
  PageSignature,
  SharedMember,
  ShareLink,
  SignatureTemplate,
  SyncOperation,
  Tag,
  UserProfile,
} from './types';

function makeSvgPageDataUrl(title: string, lines: string[], bg = '#ffffff', accent = '#1e293b'): string {
  const escapedLines = lines
    .map(
      (line, i) =>
        `<text x="48" y="${150 + i * 32}" font-family="Inter, Arial, sans-serif" font-size="16" fill="#1e293b">${line.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`,
    )
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="595" height="842" viewBox="0 0 595 842">
    <rect width="595" height="842" fill="${bg}"/>
    <rect x="32" y="32" width="531" height="778" fill="none" stroke="#e2e6ec" stroke-width="2"/>
    <text x="48" y="88" font-family="Inter, Arial, sans-serif" font-size="24" font-weight="700" fill="${accent}">${title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>
    <line x1="48" y1="108" x2="547" y2="108" stroke="#cbd5e1" stroke-width="2"/>
    ${escapedLines}
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function makeSignatureSvgDataUrl(name: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="80" viewBox="0 0 240 80">
    <path d="M18 52 C40 15, 65 65, 92 36 C115 12, 138 58, 175 34 C190 25, 208 48, 224 38" fill="none" stroke="#111827" stroke-width="3.2" stroke-linecap="round"/>
    <text x="20" y="72" font-family="Inter, Arial, sans-serif" font-size="11" fill="#475569">${name.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export interface AppSeedBundle {
  user: UserProfile;
  folders: Folder[];
  tags: Tag[];
  documents: DocumentRecord[];
  pages: PageRecord[];
  annotations: AnnotationLayer[];
  signatureTemplates: SignatureTemplate[];
  pageSignatures: PageSignature[];
  ocrResults: OCRResult[];
  shareLinks: ShareLink[];
  sharedMembers: SharedMember[];
  comments: PageComment[];
  jobs: ConversionJob[];
  connectors: CloudConnector[];
  syncQueue: SyncOperation[];
}

export function createSeedBundle(): AppSeedBundle {
  const now = '2026-11-26T09:00:00.000Z';
  const userId = 'u-owner-01';

  const user: UserProfile = {
    id: userId,
    email: 'workspace@docscanner.local',
    display_name: 'Alex Rivera',
    default_email_self: 'alex.rivera@docscanner.local',
    storage_used_bytes: 4_820_400,
    app_lock_enabled: false,
    app_lock_pin: '2468',
    preferences: {
      wifi_only_sync: true,
      default_filter: 'magic_color',
      default_page_size: 'A4',
      default_ocr_langs: ['en'],
      naming_template: 'Scan_{YYYY-MM-DD}_{HHmmss}',
      auto_crop: true,
      auto_capture: false,
      capture_hd: true,
    },
    created_at: now,
    updated_at: now,
  };

  const folders: Folder[] = [
    {
      id: 'fld-contracts',
      user_id: userId,
      parent_id: null,
      original_parent_id: null,
      name: 'Contracts & Legal',
      is_locked: false,
      is_trashed: false,
      trashed_at: null,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'fld-taxes',
      user_id: userId,
      parent_id: null,
      original_parent_id: null,
      name: '2026 Taxes & Receipts',
      is_locked: false,
      is_trashed: false,
      trashed_at: null,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'fld-ids',
      user_id: userId,
      parent_id: null,
      original_parent_id: null,
      name: 'Private Identity Vault',
      is_locked: true,
      is_trashed: false,
      trashed_at: null,
      created_at: now,
      updated_at: now,
    },
  ];

  const tags: Tag[] = [
    { id: 'tag-contracts', user_id: userId, name: 'Contracts', color_hex: '#2f5bea', created_at: now },
    { id: 'tag-tax', user_id: userId, name: 'Tax', color_hex: '#166534', created_at: now },
    { id: 'tag-receipts', user_id: userId, name: 'Receipts', color_hex: '#9a3412', created_at: now },
    { id: 'tag-ids', user_id: userId, name: 'IDs', color_hex: '#555e6a', created_at: now },
  ];

  const documents: DocumentRecord[] = [
    {
      id: 'doc-contract-01',
      user_id: userId,
      folder_id: 'fld-contracts',
      original_folder_id: null,
      title: 'Master Services Agreement - Northwind Logistics',
      doc_type: 'scan',
      source_format: 'image',
      page_count: 2,
      total_size_bytes: 1_940_000,
      is_password_protected: false,
      pdf_settings: { page_size: 'A4', orientation: 'portrait', margin_mm: 10, show_page_numbers: true },
      sync_status: 'synced',
      version: 2,
      is_trashed: false,
      trashed_at: null,
      tag_ids: ['tag-contracts'],
      created_at: '2026-11-25T14:10:00.000Z',
      updated_at: '2026-11-26T08:45:00.000Z',
    },
    {
      id: 'doc-receipt-02',
      user_id: userId,
      folder_id: 'fld-taxes',
      original_folder_id: null,
      title: 'Q4 Hardware & Office Equipment Expense Receipt #2026-1189-ARCHIVED',
      doc_type: 'scan',
      source_format: 'image',
      page_count: 1,
      total_size_bytes: 840_000,
      is_password_protected: false,
      pdf_settings: { page_size: 'A4', orientation: 'portrait', margin_mm: 8, show_page_numbers: false },
      sync_status: 'pending_upload',
      version: 1,
      is_trashed: false,
      trashed_at: null,
      tag_ids: ['tag-tax', 'tag-receipts'],
      created_at: '2026-11-24T11:20:00.000Z',
      updated_at: '2026-11-26T08:30:00.000Z',
    },
    {
      id: 'doc-id-03',
      user_id: userId,
      folder_id: 'fld-ids',
      original_folder_id: null,
      title: 'Employee Badge & Driver License A4 Copy',
      doc_type: 'id_composite',
      source_format: 'image',
      page_count: 1,
      total_size_bytes: 1_120_000,
      is_password_protected: true,
      pdf_password: 'demo-password',
      pdf_settings: { page_size: 'A4', orientation: 'portrait', margin_mm: 12, show_page_numbers: false },
      sync_status: 'synced',
      version: 1,
      is_trashed: false,
      trashed_at: null,
      tag_ids: ['tag-ids'],
      created_at: '2026-11-22T09:15:00.000Z',
      updated_at: '2026-11-22T09:15:00.000Z',
    },
    {
      id: 'doc-trashed-04',
      user_id: userId,
      folder_id: null,
      original_folder_id: 'fld-taxes',
      title: 'Draft Duplicate Parking Slip',
      doc_type: 'scan',
      source_format: 'image',
      page_count: 1,
      total_size_bytes: 420_000,
      is_password_protected: false,
      pdf_settings: { page_size: 'A4', orientation: 'portrait', margin_mm: 10, show_page_numbers: false },
      sync_status: 'synced',
      version: 1,
      is_trashed: true,
      trashed_at: '2026-11-25T18:00:00.000Z',
      tag_ids: ['tag-receipts'],
      created_at: '2026-11-20T10:00:00.000Z',
      updated_at: '2026-11-25T18:00:00.000Z',
    },
  ];

  const page1Img = makeSvgPageDataUrl('MASTER SERVICES AGREEMENT', [
    'Agreement Ref: NW-2026-8841',
    'Effective Date: November 26, 2026',
    'Parties: Northwind Logistics LLC and Workspace Studio',
    '1. Scope of Services: Document digitization, OCR indexing,',
    '   and encrypted archiving workflows.',
    '2. Deliverables: Watermark-free HD PDF and DOCX exports.',
    '3. Payment Terms: Net 30 from invoice acceptance.',
  ]);
  const page2Img = makeSvgPageDataUrl('SIGNATURE & ACCEPTANCE PAGE', [
    'IN WITNESS WHEREOF, the parties execute this Agreement:',
    'Authorized Signatory: Alex Rivera',
    'Title: Operations Lead',
    'Date: November 26, 2026',
    'Verification Hash: SHA256-CLEAN-ROOM-VERIFIED',
  ]);
  const page3Img = makeSvgPageDataUrl('EXPENSE RECEIPT #2026-1189', [
    'Vendor: Harbor Office Supply Co.',
    'Invoice No: INV-2026-1189',
    'Date: 2026-11-24',
    'Subtotal: $240.00',
    'Tax (8.5%): $20.40',
    'Total Paid: $260.40',
  ]);
  const page4Img = makeSvgPageDataUrl('2-SIDED ID COMPOSITE (A4)', [
    '[Front Side Centered — Verification Specimen]',
    'Holder: Alex Rivera | ID: DOC-99402-A',
    'Issued: 2025-01-10 | Valid Thru: 2030-01-10',
    '-----------------------------------------',
    '[Back Side Centered — Barcode & Endorsements]',
    'Protected Copy — Internal Verification Only',
  ]);
  const page5Img = makeSvgPageDataUrl('PARKING RECEIPT DRAFT', [
    'Garage Zone B · Entry 08:12 · Exit 11:45',
    'Total: $14.00',
  ]);

  const defaultQuad: PageRecord['crop_quad'] = [
    { x: 0.04, y: 0.04 },
    { x: 0.96, y: 0.04 },
    { x: 0.96, y: 0.96 },
    { x: 0.04, y: 0.96 },
  ];

  const pages: PageRecord[] = [
    {
      id: 'pg-01',
      document_id: 'doc-contract-01',
      user_id: userId,
      page_index: 0,
      image_data_url: page1Img,
      raw_image_data_url: page1Img,
      crop_quad: defaultQuad,
      rotation_deg: 0,
      filter_mode: 'magic_color',
      filter_params: { brightness: 4, contrast: 12, detail: 8 },
      ai_enhancements: { remove_creases: true, remove_bleed: false, remove_fingers: false, remove_moire: false },
      width_px: 1240,
      height_px: 1754,
      size_bytes: 980_000,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'pg-02',
      document_id: 'doc-contract-01',
      user_id: userId,
      page_index: 1,
      image_data_url: page2Img,
      raw_image_data_url: page2Img,
      crop_quad: defaultQuad,
      rotation_deg: 0,
      filter_mode: 'magic_color',
      filter_params: { brightness: 0, contrast: 10, detail: 5 },
      ai_enhancements: { remove_creases: false, remove_bleed: false, remove_fingers: false, remove_moire: false },
      width_px: 1240,
      height_px: 1754,
      size_bytes: 960_000,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'pg-03',
      document_id: 'doc-receipt-02',
      user_id: userId,
      page_index: 0,
      image_data_url: page3Img,
      raw_image_data_url: page3Img,
      crop_quad: defaultQuad,
      rotation_deg: 0,
      filter_mode: 'bw',
      filter_params: { brightness: 6, contrast: 18, detail: 10 },
      ai_enhancements: { remove_creases: false, remove_bleed: false, remove_fingers: false, remove_moire: false },
      width_px: 1240,
      height_px: 1754,
      size_bytes: 840_000,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'pg-04',
      document_id: 'doc-id-03',
      user_id: userId,
      page_index: 0,
      image_data_url: page4Img,
      raw_image_data_url: page4Img,
      crop_quad: defaultQuad,
      rotation_deg: 0,
      filter_mode: 'enhance',
      filter_params: { brightness: 0, contrast: 8, detail: 12 },
      ai_enhancements: { remove_creases: false, remove_bleed: false, remove_fingers: false, remove_moire: true },
      width_px: 1240,
      height_px: 1754,
      size_bytes: 1_120_000,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'pg-05',
      document_id: 'doc-trashed-04',
      user_id: userId,
      page_index: 0,
      image_data_url: page5Img,
      raw_image_data_url: page5Img,
      crop_quad: defaultQuad,
      rotation_deg: 0,
      filter_mode: 'grayscale',
      filter_params: { brightness: 0, contrast: 0, detail: 0 },
      ai_enhancements: { remove_creases: false, remove_bleed: false, remove_fingers: false, remove_moire: false },
      width_px: 1240,
      height_px: 1754,
      size_bytes: 420_000,
      created_at: now,
      updated_at: now,
    },
  ];

  const signatureTemplates: SignatureTemplate[] = [
    {
      id: 'sig-tpl-01',
      user_id: userId,
      name: 'Alex Rivera (Primary)',
      kind: 'signature',
      image_data_url: makeSignatureSvgDataUrl('Alex Rivera'),
      source_type: 'drawn',
      default_color: '#111827',
      stroke_width: 2.5,
      created_at: now,
    },
    {
      id: 'sig-tpl-02',
      user_id: userId,
      name: 'APPROVED · INTERNAL',
      kind: 'stamp',
      image_data_url: makeSignatureSvgDataUrl('APPROVED'),
      source_type: 'generated_stamp',
      default_color: '#166534',
      stroke_width: 2,
      created_at: now,
    },
  ];

  const pageSignatures: PageSignature[] = [
    {
      id: 'psig-01',
      page_id: 'pg-02',
      user_id: userId,
      signature_template_id: 'sig-tpl-01',
      snapshot_image_data_url: signatureTemplates[0].image_data_url,
      x_norm: 0.52,
      y_norm: 0.68,
      width_norm: 0.32,
      height_norm: 0.11,
      rotation_deg: 0,
      applied_to_all_pages: false,
      created_at: now,
    },
  ];

  const annotations: AnnotationLayer[] = [
    {
      id: 'ann-01',
      page_id: 'pg-01',
      user_id: userId,
      layer_type: 'note',
      payload: { text: 'Verified Net 30 clause with Legal.', x_norm: 0.1, y_norm: 0.72 },
      z_index: 1,
      created_at: now,
      updated_at: now,
    },
  ];

  const ocrResults: OCRResult[] = [
    {
      id: 'ocr-01',
      page_id: 'pg-01',
      document_id: 'doc-contract-01',
      user_id: userId,
      engine: 'local_fast',
      languages: ['en'],
      raw_text:
        'MASTER SERVICES AGREEMENT\nAgreement Ref: NW-2026-8841\nEffective Date: November 26, 2026\nParties: Northwind Logistics LLC and Workspace Studio\n1. Scope of Services: Document digitization, OCR indexing, and encrypted archiving workflows.\n2. Deliverables: Watermark-free HD PDF and DOCX exports.\n3. Payment Terms: Net 30 from invoice acceptance.',
      status: 'completed',
      updated_at: now,
    },
    {
      id: 'ocr-03',
      page_id: 'pg-03',
      document_id: 'doc-receipt-02',
      user_id: userId,
      engine: 'cloud_precise',
      languages: ['en'],
      raw_text:
        'Vendor: Harbor Office Supply Co.\nInvoice No: INV-2026-1189\nDate: 2026-11-24\nSubtotal: $240.00\nTax (8.5%): $20.40\nTotal Paid: $260.40',
      structured_data: {
        vendor: 'Harbor Office Supply Co.',
        invoice_number: 'INV-2026-1189',
        date: '2026-11-24',
        subtotal: 240.0,
        tax: 20.4,
        total: 260.4,
      },
      status: 'completed',
      updated_at: now,
    },
  ];

  const shareLinks: ShareLink[] = [
    {
      id: 'lnk-01',
      document_id: 'doc-contract-01',
      user_id: userId,
      token: 'northwind-msa-2026',
      access_role: 'view',
      expires_at: '2026-12-31T23:59:59.000Z',
      is_revoked: false,
      download_allowed: true,
      view_count: 3,
      created_at: now,
    },
  ];

  const sharedMembers: SharedMember[] = [
    {
      id: 'mem-01',
      resource_type: 'document',
      document_id: 'doc-contract-01',
      folder_id: null,
      user_id: userId,
      invited_email: 'counsel@northwind.example',
      role: 'commenter',
      status: 'accepted',
      created_at: now,
    },
  ];

  const comments: PageComment[] = [
    {
      id: 'cmt-01',
      document_id: 'doc-contract-01',
      page_id: 'pg-01',
      author_name: 'Maya Lin (Legal)',
      body: 'Clause 3 Net 30 looks approved for signature.',
      resolved: false,
      created_at: '2026-11-26T08:40:00.000Z',
    },
  ];

  const jobs: ConversionJob[] = [
    {
      id: 'job-01',
      user_id: userId,
      document_id: 'doc-contract-01',
      job_type: 'pdf_to_word',
      input_summary: 'Master Services Agreement (2 pages)',
      status: 'completed',
      output_filename: 'Master_Services_Agreement.docx',
      output_format: 'docx',
      output_size_bytes: 184_200,
      result_preview: 'Converted 2 pages into structured DOCX paragraphs.',
      created_at: '2026-11-26T08:50:00.000Z',
      completed_at: '2026-11-26T08:50:04.000Z',
    },
  ];

  const connectors: CloudConnector[] = [
    {
      id: 'con-gdrive',
      provider: 'google_drive',
      label: 'Google Drive',
      connected: false,
      auto_upload_enabled: false,
      target_folder_path: '/DocScanner',
      last_synced_at: null,
    },
    {
      id: 'con-dropbox',
      provider: 'dropbox',
      label: 'Dropbox',
      connected: false,
      auto_upload_enabled: false,
      target_folder_path: '/Apps/DocScanner',
      last_synced_at: null,
    },
    {
      id: 'con-onedrive',
      provider: 'onedrive',
      label: 'Microsoft OneDrive',
      connected: false,
      auto_upload_enabled: false,
      target_folder_path: '/Documents/DocScanner',
      last_synced_at: null,
    },
    {
      id: 'con-box',
      provider: 'box',
      label: 'Box',
      connected: false,
      auto_upload_enabled: false,
      target_folder_path: '/DocScanner',
      last_synced_at: null,
    },
    {
      id: 'con-evernote',
      provider: 'evernote',
      label: 'Evernote',
      connected: false,
      auto_upload_enabled: false,
      target_folder_path: 'DocScanner Notebook',
      last_synced_at: null,
    },
  ];

  const syncQueue: SyncOperation[] = [
    {
      id: 'sync-01',
      device_id: 'android-pixel-local',
      client_op_id: 'op-1001',
      entity_type: 'document',
      entity_id: 'doc-receipt-02',
      operation: 'upsert',
      base_version: 1,
      state: 'pending',
      created_at: '2026-11-26T08:31:00.000Z',
    },
  ];

  return {
    user,
    folders,
    tags,
    documents,
    pages,
    annotations,
    signatureTemplates,
    pageSignatures,
    ocrResults,
    shareLinks,
    sharedMembers,
    comments,
    jobs,
    connectors,
    syncQueue,
  };
}
