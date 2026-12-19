import { AsyncLocalStorage } from 'node:async_hooks';
import { ForbiddenException } from '@nestjs/common';

import { isManualOnlyPlatform } from './manual-only-platforms';
export { isManualOnlyPlatform, manualOnlyPlatforms } from './manual-only-platforms';

const externalAccess = new AsyncLocalStorage<boolean>();

export const withExternalPlatformAccess = <T>(callback: () => T): T =>
  externalAccess.run(true, callback);

export const isExternalPlatformAccess = () => externalAccess.getStore() === true;

export const manualOnlyPlatformMessage = (provider: string) =>
  `${provider.toLowerCase() === 'youtube' ? 'YouTube' : provider} is not available through the API or AI agents. Please publish manually in Antares Social (https://antaressocial.com/launches).`;

export function assertManualOnlyPlatform(provider?: string | null) {
  if (provider && isManualOnlyPlatform(provider)) {
    throw new ForbiddenException(manualOnlyPlatformMessage(provider));
  }
}

export function assertExternalPlatformAccess(provider?: string | null) {
  if (isExternalPlatformAccess()) assertManualOnlyPlatform(provider);
}

export function filterExternalPlatforms<T>(items: T[], provider: (item: T) => string | undefined | null): T[] {
  return isExternalPlatformAccess()
    ? items.filter((item) => !isManualOnlyPlatform(provider(item)))
    : items;
}
