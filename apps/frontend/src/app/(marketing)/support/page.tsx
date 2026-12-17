import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Support | Antares Social',
};

export default function SupportPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-6 py-16">
      <Link href="/" className="font-semibold text-[#bd1f1f]">Antares Social</Link>
      <h1 className="text-3xl font-bold">Support</h1>
      <p>For help with your account, subscription, social channels or ChatGPT connection, contact our support team.</p>
      <a className="font-semibold text-[#bd1f1f] underline" href="mailto:support@antaressocial.com">
        support@antaressocial.com
      </a>
      <p>Include a description of the issue and any relevant error message. Please do not send passwords or access tokens.</p>
      <p className="flex gap-4 text-sm">
        <a href="/privacy">Privacy Policy</a>
        <a href="/termofuse.pdf">Terms of Use</a>
      </p>
    </main>
  );
}
