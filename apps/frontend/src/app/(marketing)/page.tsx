import Image from 'next/image';
import Link from 'next/link';

const platforms = [
  'Facebook',
  'Instagram',
  'LinkedIn',
  'TikTok',
  'YouTube',
  'Pinterest',
  'Threads',
  'Bluesky',
];

const workflow = [
  {
    title: 'Connect your channels',
    description: 'Bring the social accounts you manage into one workspace.',
  },
  {
    title: 'Create and review',
    description: 'Write a draft, add media, and tailor it to each channel.',
  },
  {
    title: 'Schedule and publish',
    description: 'Choose a time on the calendar or publish when you’re ready.',
  },
  {
    title: 'See what worked',
    description: 'Check publishing status and review metrics on supported channels.',
  },
];

const features = [
  {
    title: 'A shared content calendar',
    description: 'See drafts and scheduled posts in one place, and spot gaps in your publishing schedule.',
  },
  {
    title: 'Multi-channel publishing',
    description: 'Start with one idea, then adapt the copy, media, and settings for each channel.',
  },
  {
    title: 'A reusable media library',
    description: 'Keep images and videos together so you can find and reuse assets when composing a post.',
  },
  {
    title: 'Drafts and collaboration',
    description: 'Share a post preview so teammates can review it before publishing.',
  },
  {
    title: 'Publishing status and analytics',
    description: 'See which posts went live and track performance where the platform provides metrics.',
  },
  {
    title: 'API and agent access',
    description: 'Use the public API or an MCP-compatible assistant to work with supported channels. YouTube is available for manual publishing only.',
  },
];

const container = 'mx-auto w-full max-w-[1320px] px-6 sm:px-10';
const primaryLink =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-btnPrimary px-6 py-3.5 font-bold text-white transition-colors hover:bg-brandHover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-btnPrimary';

export default function MarketingHome() {
  return (
    <div className="min-h-screen bg-[#fbfaf8] text-[#201919]">
      <header className={`${container} flex items-center justify-between gap-4 py-5`}>
        <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight sm:text-xl">
          <Image src="/favicon.png" alt="" width={34} height={34} unoptimized />
          Antares Social
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-5 text-sm font-bold">
          <a href="#features" className="hidden hover:text-btnPrimary sm:inline">Features</a>
          <a href="#automation" className="hidden hover:text-btnPrimary md:inline">API &amp; agents</a>
          <Link href="/auth/login" className="rounded-xl border border-[#ded4d1] px-4 py-2.5 hover:border-btnPrimary hover:text-btnPrimary">
            Sign in
          </Link>
        </nav>
      </header>

      <main>
        <section className={`${container} pb-12 pt-10 sm:pt-16 lg:pt-20`}>
          <div className="grid items-center gap-10 lg:grid-cols-[0.93fr_1.07fr] lg:gap-14">
            <div>
              <h1 className="max-w-[16ch] text-[clamp(2.75rem,5.15vw,5rem)] font-bold leading-[1.03] tracking-[-0.055em]">
                Your social content, <span className="text-btnPrimary">one calendar.</span>
              </h1>
              <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-[#625553]">
                Write, schedule, and publish across channels from one workspace.
                Keep your drafts, media, and publishing schedule together.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/auth" className={primaryLink}>
                  Create an account <span aria-hidden="true">→</span>
                </Link>
                <a href="#workflow" className="inline-flex items-center justify-center rounded-xl border border-[#ded4d1] bg-white px-6 py-3.5 font-bold hover:border-btnPrimary">
                  See how it works
                </a>
              </div>
            </div>
            <Image
              src="/antares-home.webp"
              alt="Illustration of a content calendar, post previews, media, and analytics in a connected workspace"
              width={1440}
              height={810}
              sizes="(max-width: 1023px) 100vw, 55vw"
              preload
              className="h-auto w-full rounded-[1.75rem] border-4 border-white shadow-[0_24px_55px_rgba(83,38,30,0.15)]"
            />
          </div>
          <ul aria-label="Supported channels include" className="mt-14 flex flex-wrap justify-center gap-x-7 gap-y-3 border-y border-[#eadfdb] py-5 text-sm font-bold text-[#625553]">
            {platforms.map((platform) => <li key={platform}>{platform}</li>)}
          </ul>
        </section>

        <section id="workflow" className="scroll-mt-10 bg-[#201919] py-16 text-white sm:py-24">
          <div className={container}>
            <h2 className="max-w-[20ch] text-4xl font-bold tracking-tight sm:text-5xl">From draft to published.</h2>
            <ol className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {workflow.map(({ title, description }) => (
                <li key={title} className="rounded-2xl border border-[#4c3b38] bg-[#2a2120] p-6">
                  <h3 className="font-bold text-[#ffa99f]">{title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#e3d1ce]">{description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="features" className="scroll-mt-10 bg-white py-16 sm:py-24">
          <div className={container}>
            <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">Manage your channels in one place.</h2>
            <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ title, description }) => (
                <article key={title} className="rounded-2xl border border-[#eadfdb] bg-[#fbfaf8] p-6">
                  <h3 className="text-lg font-bold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#625553]">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="automation" className="scroll-mt-10 bg-[#f3eae6] py-16 sm:py-24">
          <div className={`${container} grid items-center gap-8 lg:grid-cols-2 lg:gap-16`}>
            <div>
              <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">Connect the tools you already use.</h2>
              <p className="mt-5 max-w-[48ch] text-lg leading-relaxed text-[#625553]">
                Connect an AI assistant through MCP, or use the public API to add social publishing to your own workflow. Drafts and scheduled posts still appear in your calendar. YouTube is excluded from the public API, MCP, connectors and AI agent actions. Connect and publish to YouTube directly in the Antares Social web or iOS editor, where you review and explicitly approve each upload.
              </p>
              <Link href="/settings?tab=agents" className="mt-6 inline-flex font-bold text-btnPrimary underline-offset-4 hover:underline">
                Open agent and API settings <span aria-hidden="true">&nbsp;→</span>
              </Link>
            </div>
            <div className="rounded-2xl bg-[#201919] p-6 text-white sm:p-8">
              <h3 className="font-bold">Publishing API</h3>
              <dl className="mt-4 divide-y divide-[#4c3b38] font-mono text-sm">
                <div className="flex flex-wrap gap-x-3 py-3">
                  <dt className="text-[#ffa99f]">GET</dt>
                  <dd>/api/public/v1/integrations</dd>
                </div>
                <div className="flex flex-wrap gap-x-3 py-3">
                  <dt className="text-[#ffa99f]">POST</dt>
                  <dd>/api/public/v1/upload</dd>
                </div>
                <div className="flex flex-wrap gap-x-3 py-3">
                  <dt className="text-[#ffa99f]">POST</dt>
                  <dd>/api/public/v1/posts</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <section className={`${container} grid gap-5 py-16 sm:py-24 lg:grid-cols-2 lg:gap-16`}>
          <h2 className="text-4xl font-bold tracking-tight">Why I built Antares Social</h2>
          <p className="max-w-[62ch] text-lg leading-relaxed text-[#625553]">
            I’m a software engineer who earned a real estate license on the side.
            When I started marketing myself, showing up consistently took more
            effort than expected. I built Antares Social to keep the work between
            having an idea and publishing it in one place.
          </p>
        </section>

        <section className="bg-[#2c1c1a] py-16 text-center text-white">
          <div className={container}>
            <h2 className="text-4xl font-bold tracking-tight">Plan your next post.</h2>
            <Link href="/auth" className={`mt-6 ${primaryLink}`}>
              Create an account <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </main>

      <footer className={`${container} flex flex-wrap items-center justify-between gap-5 py-8 text-sm text-[#625553]`}>
        <p>© {new Date().getFullYear()} Antares Technology LLC.</p>
        <nav aria-label="Legal" className="flex gap-5">
          <a href="https://antaressocial.com/privacy" className="hover:text-btnPrimary">Privacy Policy</a>
          <a href="https://antaressocial.com/termofuse.pdf" className="hover:text-btnPrimary">Terms of Use</a>
        </nav>
      </footer>
    </div>
  );
}
