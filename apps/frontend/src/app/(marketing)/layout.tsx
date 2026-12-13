import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { jakartaSans } from '@gitroom/frontend/fonts/plus-jakarta-sans/plus.jakarta.sans.font';
import './marketing.scss';

export const metadata: Metadata = {
  title: 'Antares Social | Social media planning and publishing',
  description:
    'Plan, schedule, and publish social content across channels from one calendar.',
  icons: { icon: '/favicon.ico' },
};

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className={jakartaSans.className}>{children}</body>
    </html>
  );
}
