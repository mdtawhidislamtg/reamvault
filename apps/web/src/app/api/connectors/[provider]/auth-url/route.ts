import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/server/auth';

const CONNECTOR_SPECS: Record<string, { authUrl: string; clientIdEnv: string; scope: string; reviewNote: string }> = {
  google_drive: {
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    clientIdEnv: 'GOOGLE_DRIVE_CLIENT_ID',
    scope: 'https://www.googleapis.com/auth/drive.file',
    reviewNote: 'Google OAuth verification required for public users; drive.file scope avoids restricted full-drive audit.',
  },
  dropbox: {
    authUrl: 'https://www.dropbox.com/oauth2/authorize',
    clientIdEnv: 'DROPBOX_CLIENT_ID',
    scope: 'files.content.write files.content.read',
    reviewNote: 'Standard Dropbox App Console review required for >500 linked users.',
  },
  onedrive: {
    authUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    clientIdEnv: 'ONEDRIVE_CLIENT_ID',
    scope: 'Files.ReadWrite.AppFolder offline_access',
    reviewNote: 'Microsoft Entra ID app registration; AppFolder limits access strictly to app folder.',
  },
  box: {
    authUrl: 'https://account.box.com/api/oauth2/authorize',
    clientIdEnv: 'BOX_CLIENT_ID',
    scope: 'root_readwrite',
    reviewNote: 'Box Developer Console OAuth2 app.',
  },
  evernote: {
    authUrl: 'https://www.evernote.com/OAuth.action',
    clientIdEnv: 'EVERNOTE_CLIENT_ID',
    scope: 'basic',
    reviewNote: 'Evernote OAuth consumer key activation required for production.',
  },
};

export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const auth = getAuthenticatedUser(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { provider } = await params;
  const spec = CONNECTOR_SPECS[provider];
  if (!spec) return NextResponse.json({ error: 'Unsupported connector' }, { status: 400 });

  const clientId = process.env[spec.clientIdEnv];
  if (!clientId) {
    return NextResponse.json({
      configured: false,
      provider,
      minimal_scope: spec.scope,
      review_note: spec.reviewNote,
      message: `Configure ${spec.clientIdEnv} in .env.local to enable live OAuth.`,
    });
  }

  const appUrl = process.env.APP_URL || req.nextUrl.origin;
  const state = crypto.randomBytes(16).toString('hex');
  const url = new URL(spec.authUrl);
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', `${appUrl}/api/connectors/${provider}/callback`);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', spec.scope);
  url.searchParams.set('state', state);

  return NextResponse.json({ configured: true, auth_url: url.toString(), minimal_scope: spec.scope });
}
