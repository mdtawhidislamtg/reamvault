import type { Metadata } from 'next';
import './globals.css';
import { StoreProvider } from '@/components/app/store-provider';

const SAFE_APP_URL = process.env.APP_URL && /^https?:\/\//i.test(process.env.APP_URL)
  ? process.env.APP_URL
  : 'http://127.0.0.1:3000';

export const metadata: Metadata = {
  metadataBase: new URL(SAFE_APP_URL),
  title: 'ReamVault — Private Document Scanner, OCR & PDF Vault',
  description: 'Keep crisp scans, searchable text, and private PDFs in your own vault — zero ads, zero subscriptions, owned by you.',
  openGraph: {
    title: 'ReamVault — Private Document Scanner, OCR & PDF Vault',
    description: 'Zero-ad document scanning, 41-language OCR, signatures, and private PDF tools.',
    siteName: 'ReamVault',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-bg text-text font-sans antialiased">
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
