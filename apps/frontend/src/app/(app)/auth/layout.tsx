export const dynamic = 'force-dynamic';
import { ReactNode } from 'react';
import loadDynamic from 'next/dynamic';
import { AttributionComponent } from '@gitroom/frontend/components/auth/attribution.component';
import { LogoTextComponent } from '@gitroom/frontend/components/ui/logo-text.component';
import { MantineWrapper } from '@gitroom/react/helpers/mantine.wrapper';
import { Toaster } from '@gitroom/react/toaster/toaster';
const ReturnUrlComponent = loadDynamic(() => import('./return.url.component'));
export default function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <MantineWrapper>
      <Toaster />
      <div className="bg-[#0E0E0E] flex flex-1 p-[12px] gap-[12px] min-h-screen w-screen text-white">
        <ReturnUrlComponent />
        <AttributionComponent />
        <div className="flex flex-col py-[40px] px-[20px] flex-1 lg:w-[600px] lg:flex-none rounded-[12px] text-white p-[12px] bg-[#1A1919]">
          <div className="w-full max-w-[440px] mx-auto justify-center gap-[20px] h-full flex flex-col text-white">
            <LogoTextComponent />
            <div className="flex">{children}</div>
          </div>
        </div>
        <aside
          aria-labelledby="auth-features"
          className="hidden flex-1 items-center justify-center rounded-xl border border-[#3a2423] bg-gradient-to-br from-[#281615] via-[#181211] to-[#101010] p-12 lg:flex xl:p-20"
        >
          <div className="w-full max-w-[520px]">
            <h2
              id="auth-features"
              className="text-[clamp(2.5rem,4.4vw,4.5rem)] font-semibold leading-[1.05] tracking-tight"
            >
              Your social content,{' '}
              <span className="text-[#f68b80]">one calendar.</span>
            </h2>
            <dl className="mt-10 divide-y divide-[#47302e] border-y border-[#47302e]">
              <div className="py-4">
                <dt className="text-base font-semibold">Plan ahead</dt>
                <dd className="mt-1 text-sm leading-relaxed text-[#ddc9c6]">
                  Organize drafts and schedule posts from a single calendar.
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-base font-semibold">Publish across channels</dt>
                <dd className="mt-1 text-sm leading-relaxed text-[#ddc9c6]">
                  Connect your social accounts and tailor posts to each platform.
                </dd>
              </div>
              <div className="py-4">
                <dt className="text-base font-semibold">See what works</dt>
                <dd className="mt-1 text-sm leading-relaxed text-[#ddc9c6]">
                  Review post performance for supported channels.
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </MantineWrapper>
  );
}
