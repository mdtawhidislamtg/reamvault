import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

const OAUTH_ENDPOINTS: Record<string, { authUrl: string; envId: string; scope: string }> = {
  google: {
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    envId: 'GOOGLE_AUTH_CLIENT_ID',
    scope: 'openid email profile',
  },
  apple: {
    authUrl: 'https://appleid.apple.com/auth/authorize',
    envId: 'APPLE_AUTH_CLIENT_ID',
    scope: 'name email',
  },
};

export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const spec = OAUTH_ENDPOINTS[provider];
  if (!spec) return NextResponse.json({ error: 'Unsupported OAuth provider' }, { status: 400 });

  const clientId = process.env[spec.envId];
  if (!clientId) {
    return NextResponse.json(
      {
        configured: false,
        error: `Set ${spec.envId} in .env.local with your own developer OAuth app credentials.`,
      },
      { status: 501 },
    );
  }

  const appUrl = process.env.APP_URL || req.nextUrl.origin;
  const redirectUri = `${appUrl}/api/auth/oauth/${provider}/callback`;
  const state = crypto.randomBytes(16).toString('hex');
  const url = new URL(spec.authUrl);
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', spec.scope);
  url.searchParams.set('state', state);

  return NextResponse.json({ configured: true, auth_url: url.toString(), state });
}
