'use client';

import React, { useState } from 'react';
import {
  Camera,
  Copy,
  Crop,
  FileText,
  Languages,
  MoreVertical,
  PenTool,
  RotateCw,
  ScanText,
  Share2,
  SlidersHorizontal,
  StickyNote,
} from 'lucide-react';
import {
  Badge,
  BottomActionToolbar,
  BottomNavigationBar,
  Button,
  CameraQuadOverlay,
  DocumentCard,
  Dropzone,
  EmptyState,
  FilterCarousel,
  FolderBreadcrumb,
  FolderTreeNode,
  IconButton,
  Input,
  InteractiveTransformBox,
  Modal,
  PasswordField,
  SearchInput,
  SegmentedToggle,
  SliderControl,
  TagChip,
  TagPicker,
  Toast,
  TopAppBar,
  type PrimaryTab,
  type QuadPoint,
} from '@/components/ui';

export default function DesignSystemPage() {
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'image' | 'text'>('image');
  const [activeTab, setActiveTab] = useState<PrimaryTab>('home');
  const [selectedTags, setSelectedTags] = useState<string[]>(['Contracts', 'Tax']);
  const [allTags, setAllTags] = useState<string[]>(['Contracts', 'Tax', 'Receipts', 'IDs']);
  const [docSelected, setDocSelected] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('magic_color');
  const [contrastVal, setContrastVal] = useState(12);
  const [quad, setQuad] = useState<[QuadPoint, QuadPoint, QuadPoint, QuadPoint]>([
    { x: 14, y: 16 },
    { x: 86, y: 12 },
    { x: 88, y: 86 },
    { x: 12, y: 84 },
  ]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  return (
    <main className="mx-auto max-w-content px-6 py-10 space-y-12">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <Badge tone="accent">Isolated Component Workbench · /design</Badge>
          <h1 className="mt-2 text-xl font-bold text-text">DocScanner Design System Primitives</h1>
          <p className="mt-1 text-sm text-text-muted">
            Built purely from CSS custom properties & Tailwind theme tokens (0 raw hex, Lucide icons, WCAG AA validated).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => setSheetOpen(true)}>
            Open Export Sheet
          </Button>
          <Button variant="primary" onClick={() => setModalOpen(true)}>
            Open Password Modal
          </Button>
        </div>
      </header>

      {/* 1. Buttons & IconButtons */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-text">Buttons & Icon Triggers</h2>
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-surface p-4">
          <Button variant="primary">Primary Action</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Delete Permanently</Button>
          <Button variant="primary" loading>
            Exporting PDF
          </Button>
          <Button variant="secondary" disabled>
            Disabled
          </Button>
          <IconButton label="Scan document" variant="fab" size="fab">
            <Camera className="h-5 w-5" aria-hidden="true" />
          </IconButton>
          <IconButton label="Crop corners" variant="surface">
            <Crop className="h-4 w-4" aria-hidden="true" />
          </IconButton>
        </div>
      </section>

      {/* 2. Inputs & Validation */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-text">Inputs, Search & Password Fields</h2>
        <div className="grid gap-4 md:grid-cols-3 rounded-lg border border-border bg-surface p-4">
          <SearchInput
            label="Search documents & OCR text"
            placeholder="Invoice #402 or keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch('')}
          />
          <Input
            label="Document title"
            defaultValue="Signed Sales Contract"
            helperText="Synced across Android and Web."
          />
          <PasswordField
            label="PDF Access Password"
            defaultValue="123"
            error="Password must be at least 6 characters."
          />
        </div>
      </section>

      {/* 3. Navigation & Viewer Toolbars */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-text">App Bars, Segmented Tabs & Viewer Toolbars</h2>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 min-w-0">
          <div className="min-w-0 overflow-hidden rounded-lg border border-border shadow-card">
            <TopAppBar
              title="Page 01"
              onBack={() => {}}
              actions={
                <>
                  <IconButton label="Re-crop page">
                    <Crop className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                  <IconButton label="Share document">
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                  <IconButton label="More actions">
                    <MoreVertical className="h-4 w-4" aria-hidden="true" />
                  </IconButton>
                </>
              }
            />
            <SegmentedToggle
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'image', label: 'Image' },
                { value: 'text', label: 'Text' },
              ]}
            />
            <div className="p-6 text-sm text-text-muted bg-surface min-h-[120px]">
              {viewMode === 'image' ? 'Enhanced page preview canvas.' : 'Selectable OCR text layer ready for copy or Word export.'}
            </div>
            <BottomActionToolbar
              variant="dark-viewer"
              actions={[
                { id: 'rotate', label: 'Rotate', icon: <RotateCw className="h-4 w-4" />, onClick: () => {} },
                { id: 'markup', label: 'Markup', icon: <PenTool className="h-4 w-4" />, onClick: () => {} },
                { id: 'word', label: 'Word', icon: <ScanText className="h-4 w-4" />, onClick: () => {} },
                { id: 'sign', label: 'Signature', icon: <FileText className="h-4 w-4" />, active: true, onClick: () => {} },
                { id: 'note', label: 'Note', icon: <StickyNote className="h-4 w-4" />, onClick: () => {} },
              ]}
            />
          </div>

          <div className="min-w-0 flex flex-col justify-between gap-4 rounded-lg border border-border bg-surface p-4">
            <BottomActionToolbar
              variant="light-card"
              actions={[
                { id: 'range', label: 'Range', icon: <SlidersHorizontal className="h-4 w-4" />, onClick: () => {} },
                { id: 'translate', label: 'Translate', icon: <Languages className="h-4 w-4" />, onClick: () => {} },
                { id: 'copy', label: 'Copy text', icon: <Copy className="h-4 w-4" />, onClick: () => {} },
                { id: 'docx', label: 'Export Word', icon: <FileText className="h-4 w-4" />, onClick: () => {} },
              ]}
            />
            <BottomNavigationBar
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              onScan={() => {}}
              toolsBadgeCount={2}
            />
          </div>
        </div>
      </section>

      {/* 4. Document Cards, Folders & Tags */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-text">Documents, Folders & Tags</h2>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 min-w-0">
          <div className="min-w-0 space-y-2 rounded-lg border border-border bg-bg p-3">
            <FolderBreadcrumb
              items={[
                { id: 'root', label: 'My Documents' },
                { id: '2026', label: '2026 Taxes' },
                { id: 'q4', label: 'Q4 Receipts' },
              ]}
              onNavigate={() => {}}
            />
            <FolderTreeNode label="My Documents" expanded hasChildren active onSelect={() => {}} onToggleExpand={() => {}} />
            <FolderTreeNode label="2026 Taxes" depth={1} hasChildren onSelect={() => {}} onToggleExpand={() => {}} />
            <FolderTreeNode label="IDs & Passports" depth={1} locked onSelect={() => {}} />
            <TagPicker
              availableTags={allTags}
              selectedTags={selectedTags}
              onToggleTag={toggleTag}
              onCreateTag={(t) => setAllTags((prev) => [...prev, t])}
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              <TagChip label="Display" variant="display" />
              <TagChip label="Selected" variant="filter" selected onToggle={() => {}} />
              <TagChip label="Removable" variant="removable" onRemove={() => {}} />
            </div>
          </div>

          <div className="min-w-0 lg:col-span-2 space-y-3">
            <DocumentCard
              title="Vendor Agreement (Signed)"
              updatedAt="Today, 10:15"
              pageCount={6}
              sizeLabel="2.4 MB"
              selectable
              selected={docSelected}
              onToggleSelect={() => setDocSelected((v) => !v)}
              isLocked
              syncStatus="synced"
              tags={['Contracts']}
              onOpen={() => {}}
              onMore={() => setSheetOpen(true)}
            />
            <DocumentCard
              title="Lab Report Scan"
              updatedAt="Yesterday"
              pageCount={3}
              sizeLabel="1.1 MB"
              syncStatus="syncing"
              sharedRole="editor"
              onOpen={() => {}}
              onMore={() => {}}
            />
            <DocumentCard
              title="Old Invoice Draft"
              updatedAt="Deleted 2d ago"
              pageCount={1}
              sizeLabel="420 KB"
              variant="trash"
              syncStatus="error"
              onRestore={() => {}}
              onPurge={() => {}}
            />
          </div>
        </div>
      </section>

      {/* 5. Scanner Overlays, Filters & Dropzone */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-text">Scanner Cropper, Filters, Signatures & Upload Dropzone</h2>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 min-w-0">
          <div className="min-w-0 flex flex-col gap-4 rounded-lg border border-border bg-surface p-4">
            <div className="flex flex-wrap items-start gap-6">
              <CameraQuadOverlay points={quad} onChange={setQuad} />
              <InteractiveTransformBox label="Primary Signature" onApplyAll={() => {}} onDelete={() => {}}>
                <span className="font-mono text-lg italic text-text">A. Rivera</span>
              </InteractiveTransformBox>
            </div>
            <FilterCarousel
              selectedId={selectedFilter}
              onSelect={setSelectedFilter}
              filters={[
                { id: 'original', label: 'Original' },
                { id: 'lighten', label: 'Lighten' },
                { id: 'magic_color', label: 'Magic Color' },
                { id: 'grayscale', label: 'Grayscale' },
                { id: 'bw', label: 'B&W' },
                { id: 'remove_shadow', label: 'No Shadow' },
              ]}
            />
            <SliderControl label="Contrast" value={contrastVal} onChange={setContrastVal} />
          </div>

          <div className="min-w-0 space-y-4">
            <Dropzone
              progress={68}
              activeFilename="Quarterly_Report.pdf"
              onFilesSelected={() => {}}
              onImportFromCloud={() => {}}
              onCancelUpload={() => {}}
            />
            <EmptyState
              icon={<FileText className="h-5 w-5" aria-hidden="true" />}
              title="No documents in this folder"
              description="Tap Scan or drop a PDF here to digitize, OCR, and organize files with zero limits."
              actionLabel="Scan Document"
              onAction={() => {}}
            />
          </div>
        </div>
      </section>

      {/* 6. Toasts & Badges */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-text">Status Toasts & Badges</h2>
        <div className="flex flex-wrap gap-2">
          <Badge tone="neutral">Local Only</Badge>
          <Badge tone="accent">OCR Ready</Badge>
          <Badge tone="success">Synced</Badge>
          <Badge tone="warning">Conflict</Badge>
          <Badge tone="danger">Failed</Badge>
        </div>
        <div className="flex flex-wrap gap-3">
          <Toast variant="progress" message="Syncing 3 pages to cloud storage..." />
          <Toast variant="success" message="Exported watermark-free HD PDF." onDismiss={() => {}} />
          <Toast variant="warning" message="Offline edit conflict detected." actionLabel="Resolve" onAction={() => {}} />
          <Toast variant="error" message="Office file exceeds 40 MB limit." onDismiss={() => {}} />
        </div>
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Set PDF Access Password"
        description="Encrypt exported PDF before sharing."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={() => setModalOpen(false)}>OK</Button>
          </>
        }
      >
        <div className="space-y-3">
          <PasswordField label="Enter New Password" placeholder="Minimum 6 characters" />
          <PasswordField label="Re-enter Password" placeholder="Repeat password" />
        </div>
      </Modal>

      <Modal
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        variant="bottom-sheet"
        title="Share & Export Document"
        description="Watermark-free full resolution."
      >
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="secondary" onClick={() => setSheetOpen(false)}>Export PDF</Button>
          <Button variant="secondary" onClick={() => setSheetOpen(false)}>Export Word (.docx)</Button>
          <Button variant="secondary" onClick={() => setSheetOpen(false)}>Share as Link</Button>
          <Button variant="secondary" onClick={() => setSheetOpen(false)}>Email to Myself</Button>
        </div>
      </Modal>
    </main>
  );
}
