'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, Users } from 'lucide-react';
import { type MemberRole } from '@docscanner/shared';
import { AppShell } from '@/components/app/app-shell';
import { useDocScanner } from '@/components/app/store-provider';
import { Badge, Button, DocumentCard, EmptyState, Input, Toast } from '@/components/ui';

/** S06: Shared With Me & Team Collaboration Hub (Viewer / Commenter / Editor roles). */
export default function SharedCollaborationPage() {
  const router = useRouter();
  const { snapshot, store, previewState } = useDocScanner();
  const [inviteEmail, setInviteEmail] = useState('');
  const [role, setRole] = useState<MemberRole>('commenter');
  const [docId, setDocId] = useState(snapshot.documents[0]?.id ?? '');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.includes('@') || !docId) return;
    store.inviteCollaborator('document', docId, inviteEmail, role);
    setToastMsg(`Invited ${inviteEmail} as ${role}.`);
    setInviteEmail('');
  };

  const sharedDocs = previewState === 'empty' ? [] : snapshot.documents.filter((d) => !d.is_trashed);

  return (
    <AppShell title="Shared With Me & Team" onBack={() => router.push('/app')}>
      <div className="space-y-6 max-w-4xl">
        {toastMsg && <Toast variant="success" message={toastMsg} onDismiss={() => setToastMsg(null)} />}

        <form onSubmit={handleInvite} className="rounded-lg border border-border bg-surface p-4 space-y-3">
          <h2 className="text-sm font-semibold text-text flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-accent-text" aria-hidden="true" />
            Invite Collaborator to Document
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Collaborator Email"
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="teammate@company.local"
              required
            />
            <label className="block text-sm space-y-1.5">
              <span className="font-medium text-text">Document</span>
              <select
                value={docId}
                onChange={(e) => setDocId(e.target.value)}
                className="w-full h-10 rounded-md border border-border-input bg-bg px-3 text-sm text-text"
              >
                {snapshot.documents.filter((d) => !d.is_trashed).map((d) => (
                  <option key={d.id} value={d.id}>{d.title}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm space-y-1.5">
              <span className="font-medium text-text">Permission Role</span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as MemberRole)}
                className="w-full h-10 rounded-md border border-border-input bg-bg px-3 text-sm text-text"
              >
                <option value="viewer">Viewer (Read-only)</option>
                <option value="commenter">Commenter (Notes & Comments)</option>
                <option value="editor">Editor (Full Modify)</option>
              </select>
            </label>
          </div>
          <Button type="submit" variant="primary" size="md">Send Collaboration Invite</Button>
        </form>

        <section className="space-y-2.5">
          <h2 className="text-sm font-semibold text-text">Active Collaborators ({snapshot.sharedMembers.length})</h2>
          {snapshot.sharedMembers.map((m) => (
            <div key={m.id} className="flex items-center justify-between rounded-md border border-border bg-bg px-3.5 py-2.5 text-xs">
              <div>
                <p className="font-semibold text-text">{m.invited_email}</p>
                <p className="text-text-muted">Resource: {m.document_id ?? m.folder_id}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="accent">{m.role}</Badge>
                <Badge tone={m.status === 'accepted' ? 'success' : 'neutral'}>{m.status}</Badge>
              </div>
            </div>
          ))}
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-text">Shared Documents</h2>
          {sharedDocs.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" aria-hidden="true" />}
              title="No shared documents yet"
              description="Documents or folders shared with your account appear here with their permission role."
            />
          ) : (
            <div className="space-y-2.5">
              {sharedDocs.slice(0, 2).map((d) => (
                <DocumentCard
                  key={d.id}
                  variant="shared"
                  sharedRole="commenter"
                  title={d.title}
                  updatedAt={d.updated_at.slice(0, 10)}
                  pageCount={d.page_count}
                  sizeLabel={`${(d.total_size_bytes / 1024 / 1024).toFixed(1)} MB`}
                  onOpen={() => router.push(`/dashboard/docs/${d.id}`)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
