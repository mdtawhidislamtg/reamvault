'use client';

import React, { useRef, useState } from 'react';
import { AlertCircle, Cloud, UploadCloud, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from './button';

export interface DropzoneProps {
  accept?: string;
  multiple?: boolean;
  hint?: string;
  progress?: number | null;
  activeFilename?: string;
  error?: string;
  disabled?: boolean;
  onFilesSelected: (files: FileList) => void;
  onImportFromCloud?: () => void;
  onCancelUpload?: () => void;
}

/** File upload dropzone for Web Dashboard & Online PDF Tools with progress and error states. */
export function Dropzone({
  accept = '.pdf,.jpg,.jpeg,.png,.docx,.xlsx,.pptx',
  multiple = true,
  hint = 'Drag and drop PDFs, images, or Office docs (up to 40 MB for Office conversion).',
  progress = null,
  activeFilename,
  error,
  disabled = false,
  onFilesSelected,
  onImportFromCloud,
  onCancelUpload,
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const triggerPick = () => {
    if (!disabled) inputRef.current?.click();
  };

  return (
    <div className="flex flex-col gap-2">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        onClick={triggerPick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            triggerPick();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled && e.dataTransfer.files.length > 0) {
            onFilesSelected(e.dataTransfer.files);
          }
        }}
        className={cn(
          'flex min-h-[180px] flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-6 text-center transition-colors cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring',
          disabled && 'opacity-50 pointer-events-none',
          error
            ? 'border-danger bg-danger-soft/60'
            : dragging
              ? 'border-accent bg-accent-soft'
              : 'border-border-input bg-surface hover:bg-surface-hover',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="sr-only"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onFilesSelected(e.target.files);
            }
          }}
        />

        <UploadCloud className="h-8 w-8 text-accent-text" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-text">
            {dragging ? 'Drop files to add' : 'Choose files or drag & drop here'}
          </p>
          <p className="mt-1 text-xs text-text-muted">{hint}</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2" onClick={(e) => e.stopPropagation()}>
          <Button size="sm" variant="primary" onClick={triggerPick} disabled={disabled}>
            Browse Device
          </Button>
          {onImportFromCloud && (
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<Cloud className="h-3.5 w-3.5" />}
              onClick={onImportFromCloud}
              disabled={disabled}
            >
              Import from Cloud
            </Button>
          )}
        </div>
      </div>

      {progress !== null && (
        <div
          aria-live="polite"
          className="flex items-center gap-3 rounded-md border border-border bg-surface-elevated p-3"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-text truncate">{activeFilename ?? 'Uploading...'}</span>
              <span className="text-text-muted">{Math.round(progress)}%</span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-pill bg-surface">
              <div
                className="h-full bg-accent transition-all duration-base"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
            </div>
          </div>
          {onCancelUpload && (
            <button
              type="button"
              onClick={onCancelUpload}
              aria-label="Cancel upload"
              className="rounded-sm p-1 text-text-muted hover:text-text hover:bg-surface-hover"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-danger bg-danger-soft px-3 py-2 text-xs font-medium text-danger"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
