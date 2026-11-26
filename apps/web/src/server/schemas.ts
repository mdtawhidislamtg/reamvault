import { z } from 'zod';

export const SignupSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
  display_name: z.string().trim().min(1).max(120),
});

export const LoginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
});

export const VerifyTokenSchema = z.object({
  token: z.string().min(10).max(200),
});

export const MagicLinkRequestSchema = z.object({
  email: z.string().email().max(254),
  token: z.string().optional(),
});

export const ResetPasswordSchema = z.object({
  email: z.string().email().max(254).optional(),
  token: z.string().min(10).max(200).optional(),
  new_password: z.string().min(8).max(128).optional(),
});

export const UpdateMeSchema = z.object({
  display_name: z.string().trim().min(1).max(120).optional(),
  default_email_self: z.string().email().max(254).optional(),
  app_lock_enabled: z.boolean().optional(),
  app_lock_pin: z.string().min(4).max(16).optional(),
  preferences: z.record(z.string(), z.unknown()).optional(),
});

export const CreateFolderSchema = z.object({
  name: z.string().trim().min(1).max(120),
  parent_id: z.string().nullable().optional(),
  is_locked: z.boolean().optional(),
});

export const UpdateFolderSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  parent_id: z.string().nullable().optional(),
  is_locked: z.boolean().optional(),
});

export const CreateDocumentSchema = z.object({
  title: z.string().trim().min(1).max(200),
  folder_id: z.string().nullable().optional(),
  doc_type: z.enum(['scan', 'imported_pdf', 'office_conversion', 'id_composite', 'collage']).optional(),
  source_format: z.enum(['image', 'pdf', 'docx', 'xlsx', 'pptx', 'txt']).optional(),
  pages: z
    .array(
      z.object({
        image_data_url: z.string().min(10).max(8_000_000),
        filter_mode: z
          .enum(['original', 'lighten', 'magic_color', 'grayscale', 'bw', 'eco', 'remove_shadow', 'enhance', 'super'])
          .optional(),
      }),
    )
    .max(100)
    .optional(),
});

export const UpdateDocumentSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  folder_id: z.string().nullable().optional(),
  is_password_protected: z.boolean().optional(),
  pdf_password: z.string().min(4).max(64).optional(),
  pdf_settings: z
    .object({
      page_size: z.enum(['A4', 'Letter', 'Legal', 'A3', 'A5']),
      orientation: z.enum(['portrait', 'landscape']),
      margin_mm: z.number().min(0).max(50),
      show_page_numbers: z.boolean(),
    })
    .optional(),
  expected_version: z.number().int().min(1).optional(),
});

export const UpdatePageSchema = z.object({
  rotation_deg: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).optional(),
  filter_mode: z
    .enum(['original', 'lighten', 'magic_color', 'grayscale', 'bw', 'eco', 'remove_shadow', 'enhance', 'super'])
    .optional(),
  filter_params: z.object({ brightness: z.number(), contrast: z.number(), detail: z.number() }).optional(),
  crop_quad: z.array(z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) })).length(4).optional(),
});

export const ReorderPagesSchema = z.object({
  ordered_page_ids: z.array(z.string().min(1)).min(1),
});

export const CreateTagSchema = z.object({
  name: z.string().trim().min(1).max(60),
  color_hex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
});

export const SetDocumentTagsSchema = z.object({
  tag_ids: z.array(z.string().min(1)),
});

export const CreateShareLinkSchema = z.object({
  access_role: z.enum(['view', 'comment', 'edit']).default('view'),
  password: z.string().min(4).max(64).optional(),
  expires_at: z.string().nullable().optional(),
  download_allowed: z.boolean().default(true),
});

export const VerifyShareLinkSchema = z.object({
  password: z.string().optional(),
});

export const InviteCollaboratorSchema = z.object({
  resource_type: z.enum(['document', 'folder']),
  resource_id: z.string().min(1),
  invited_email: z.string().email().max(254),
  role: z.enum(['viewer', 'commenter', 'editor']),
});

export const AddCommentSchema = z.object({
  page_id: z.string().nullable().optional(),
  body: z.string().trim().min(1).max(2000),
});

export const EmailSelfSchema = z.object({
  to_email: z.string().email().max(254).optional(),
  format: z.enum(['pdf', 'jpg']).default('pdf'),
});

export const ConvertJobSchema = z.object({
  job_type: z.enum([
    'pdf_to_word', 'pdf_to_excel', 'pdf_to_ppt', 'pdf_to_jpg', 'pdf_to_long_image',
    'pdf_to_txt', 'pdf_to_md', 'img_to_word', 'img_to_excel', 'img_to_ppt',
    'office_to_pdf', 'office_upgrade', 'merge_pdf', 'split_pdf', 'extract_pdf',
    'compress_pdf', 'pdf_watermark_add', 'pdf_watermark_remove', 'pdf_protect',
    'test_erase', 'photo_restore', 'formula_extract', 'receipt_extract',
    'tamper_check', 'ai_detect', 'translate_layout',
  ]),
  document_id: z.string().nullable().optional(),
  document_ids: z.array(z.string()).optional(),
  options: z.record(z.string(), z.unknown()).optional(),
  idempotency_key: z.string().max(120).optional(),
});

export const SyncPushSchema = z.object({
  device_id: z.string().min(1).max(120),
  operations: z.array(
    z.object({
      client_op_id: z.string().min(1).max(120),
      entity_type: z.enum(['folder', 'document', 'page', 'tag', 'page_comment']),
      entity_id: z.string().min(1),
      operation: z.enum(['upsert', 'delete']),
      base_version: z.number().int().min(0),
      payload: z.record(z.string(), z.unknown()).optional(),
    }),
  ),
});
