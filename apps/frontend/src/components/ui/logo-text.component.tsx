import Image from 'next/image';

export const LogoTextComponent = () => (
  <span className="inline-flex items-center gap-3">
    <Image src="/favicon.png" unoptimized alt="" width={36} height={36} />
    <span className="text-xl font-semibold tracking-tight">Antares Social</span>
  </span>
);
