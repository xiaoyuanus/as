// Platforms that can only be used in the first-party publishing interface.
export const manualOnlyPlatforms: ReadonlySet<string> = new Set(['youtube']);

export const isManualOnlyPlatform = (provider?: string | null) =>
  !!provider && manualOnlyPlatforms.has(provider.toLowerCase());
