import type { Metadata } from 'next';
import './globals.css';
import { StoreProvider } from '@/components/app/store-provider';

export const metadata: Metadata = {
  title: 'DocScanner Suite — Clean-Room Document Scanner & PDF Tools',
  description: 'Free, watermark-free mobile and web document scanner, OCR, e-sign, and PDF suite.',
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
