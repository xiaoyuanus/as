import Image from 'next/image';

export const Logo = () => (
  <span className="mt-2 flex size-[60px] shrink-0 items-center justify-center">
    <Image src="/favicon.png" unoptimized alt="Antares Social" width={44} height={44} />
  </span>
);
