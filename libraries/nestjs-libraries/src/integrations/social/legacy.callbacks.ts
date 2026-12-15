const legacyCallbackPaths = {
  discord: '/callback/discord',
  facebook: '/facebook-callback',
  'instagram-standalone': '/instagram-business/callback',
  linkedin: '/linkedin/callback',
  'linkedin-page': '/linkedin/callback',
  mastodon: '/mastodon/callback',
  pinterest: '/pinterest-callback',
  threads: '/threads/callback/',
  tiktok: '/tiktok/callback',
  tumblr: '/tumblr-callback',
  x: '/twitter/callback',
  youtube: '/youtube/callback',
} as const;

export type LegacyCallbackProvider = keyof typeof legacyCallbackPaths;

const linkedInPageStatePrefix = 'linkedin-page-';
const providersUsingHttpsRelay = ['instagram-standalone', 'threads', 'tiktok'];

export function usesLegacyCallback(provider: LegacyCallbackProvider) {
  return (process.env.LEGACY_SOCIAL_CALLBACKS || '')
    .split(',')
    .some((item) => item.trim() === provider);
}

export function socialCallbackUrl(
  provider: LegacyCallbackProvider,
  fallback?: string
) {
  const origin = process.env.FRONTEND_URL;
  if (usesLegacyCallback(provider)) {
    return new URL(legacyCallbackPaths[provider], origin).href;
  }

  const relay =
    providersUsingHttpsRelay.includes(provider) && origin?.indexOf('https') === -1
      ? 'https://redirectmeto.com/'
      : '';
  return fallback ?? `${relay}${origin}/integrations/social/${provider}`;
}

export function legacyLinkedInPageState(state: string) {
  return usesLegacyCallback('linkedin-page')
    ? linkedInPageStatePrefix + state
    : state;
}

export function legacyCallbackProvider(pathname: string, state: string | null) {
  const path = pathname.replace(/\/$/, '');
  if (path === '/linkedin/callback') {
    const provider = state?.startsWith(linkedInPageStatePrefix)
      ? 'linkedin-page'
      : 'linkedin';
    return usesLegacyCallback(provider) ? provider : undefined;
  }

  return (Object.keys(legacyCallbackPaths) as LegacyCallbackProvider[]).find(
    (provider) =>
      usesLegacyCallback(provider) &&
      legacyCallbackPaths[provider].replace(/\/$/, '') === path
  );
}
