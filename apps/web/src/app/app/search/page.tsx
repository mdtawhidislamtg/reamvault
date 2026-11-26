'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { AppShell } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, DocumentCard, EmptyState, SearchInput, TagPicker } from '@/components/ui';

/** S05: Smart Combined Search (Title, Tags, OCR Full Text, Doc Type) & Tag CRUD Manager. */
export default function SearchAndTagsPage() {
  const router = useRouter();
  const { snapshot, store, previewState } = useDocScanner();
  const [query, setQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [docTypeFilter, setDocTypeFilter] = useState<string>('all');

  const allDocs = previewState === 'empty' ? [] : store.listDocuments({ trashed: false, query });
  const results = allDocs.filter((doc) => {
    if (docTypeFilter !== 'all' && doc.doc_type !== docTypeFilter) return false;
    if (selectedTags.length > 0) {
      const docTagNames = doc.tag_ids.map((tid) => snapshot.tags.find((t) => t.id === tid)?.name ?? '');
      if (!selectedTags.every((t) => docTagNames.includes(t))) return false;
    }
    return true;
  });

  const toggleTagName = (name: string) => {
    setSelectedTags((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]));
  };

  return (
    <AppShell title="Smart Search & Tags" onBack={() => router.push('/app')}>
      <div className="space-y-5 max-w-4xl">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <SearchInput
              label="Search titles, tags, and OCR full text"
              placeholder="Try 'Northwind', 'Net 30', or '$260.40'..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery('')}
            />
          </div>
          <label className="block text-sm space-y-1.5">
            <span className="font-medium text-text">Document Type</span>
            <select
              value={docTypeFilter}
              onChange={(e) => setDocTypeFilter(e.target.value)}
              className="w-full h-10 rounded-md border border-border-input bg-bg px-3 text-sm text-text"
            >
              <option value="all">All Types</option>
              <option value="scan">Camera Scans</option>
              <option value="id_composite">ID / Passport Copies</option>
              <option value="imported_pdf">Imported PDFs</option>
              <option value="collage">Collages</option>
            </select>
          </label>
        </div>

        <div className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-text-muted">Manage & Filter by Tags</h2>
          <TagPicker
            availableTags={snapshot.tags.map((t) => t.name)}
            selectedTags={selectedTags}
            onToggleTag={toggleTagName}
            onCreateTag={(name) => store.createTag(name)}
          />
        </div>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-text">Search Results</h2>
            <Badge tone="accent">{results.length}</Badge>
          </div>

          {results.length === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5" aria-hidden="true" />}
              title="No documents matched"
              description="No titles, tags, or OCR text snippets matched your current filter combination."
              actionLabel="Reset Search"
              onAction={() => {
                setQuery('');
                setSelectedTags([]);
                setDocTypeFilter('all');
              }}
            />
          ) : (
            <div className="space-y-2.5">
              {results.map((doc) => {
                const ocrMatch = query
                  ? snapshot.ocrResults.find(
                      (o) => o.document_id === doc.id && o.raw_text.toLowerCase().includes(query.toLowerCase()),
                    )
                  : undefined;
                return (
                  <div key={doc.id} className="space-y-1">
                    <DocumentCard
                      title={doc.title}
                      updatedAt={doc.updated_at.slice(0, 10)}
                      pageCount={doc.page_count}
                      sizeLabel={`${(doc.total_size_bytes / 1024 / 1024).toFixed(1)} MB`}
                      tags={doc.tag_ids.map((tid) => snapshot.tags.find((t) => t.id === tid)?.name ?? '').filter(Boolean)}
                      onOpen={() => router.push(`/app/docs/${doc.id}`)}
                    />
                    {ocrMatch && (() => {
                      const idx = ocrMatch.raw_text.toLowerCase().indexOf(query.trim().toLowerCase());
                      const start = idx > 45 ? idx - 45 : 0;
                      const snippet = ocrMatch.raw_text.slice(start, start + 140).replace(/\s+/g, ' ');
                      return (
                        <p className="px-3 text-xs text-accent-text bg-accent-soft rounded-sm py-1">
                          OCR match: {start > 0 ? '...' : ''}{snippet}...
                        </p>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
