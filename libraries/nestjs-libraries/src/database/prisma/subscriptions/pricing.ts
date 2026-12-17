export interface PricingInnerInterface {
  current: string;
  month_price: number;
  year_price: number;
  channel?: number;
  posts_per_month: number;
  team_members: boolean;
  community_features: boolean;
  featured_by_gitroom: boolean;
  ai: boolean;
  import_from_channels: boolean;
  image_generator?: boolean;
  image_generation_count: number;
  generate_videos: number;
  clipping_minutes: number;
  automation_runs: number; // comment automation runs a month, one run is one person answered on one post
  public_api: boolean;
  webhooks: number;
  autoPost: boolean;
}
export interface PricingInterface {
  [key: string]: PricingInnerInterface;
}
export const webMonthlyPlans = ['STANDARD', 'PRO', 'ULTIMATE'] as const;
export type WebMonthlyPlan = (typeof webMonthlyPlans)[number];
export const webPlanLabels: Record<string, string> = {
  FREE: 'Free',
  STANDARD: 'Standard',
  TEAM: 'Team',
  PRO: 'Premium',
  ULTIMATE: 'Professional',
};

export const pricing: PricingInterface = {
  FREE: {
    current: 'FREE',
    month_price: 0,
    year_price: 0,
    channel: 0,
    image_generation_count: 0,
    posts_per_month: 0,
    team_members: false,
    community_features: false,
    featured_by_gitroom: false,
    ai: false,
    import_from_channels: false,
    image_generator: false,
    public_api: false,
    webhooks: 0,
    autoPost: false,
    generate_videos: 0,
    clipping_minutes: 0,
    automation_runs: 0,
  },
  STANDARD: {
    current: 'STANDARD',
    month_price: 9.99,
    year_price: 278,
    channel: 5,
    posts_per_month: 100,
    image_generation_count: 0,
    team_members: false,
    ai: false,
    community_features: false,
    featured_by_gitroom: false,
    import_from_channels: true,
    image_generator: false,
    public_api: false,
    webhooks: 2,
    autoPost: false,
    generate_videos: 0,
    clipping_minutes: 0,
    automation_runs: 0,
  },
  TEAM: {
    current: 'TEAM',
    month_price: 39,
    year_price: 374,
    channel: 10,
    posts_per_month: 1000000,
    image_generation_count: 100,
    community_features: true,
    team_members: true,
    featured_by_gitroom: true,
    ai: true,
    import_from_channels: true,
    image_generator: true,
    public_api: true,
    webhooks: 10,
    autoPost: true,
    generate_videos: 10,
    clipping_minutes: 120,
    automation_runs: 3000,
  },
  PRO: {
    current: 'PRO',
    month_price: 29.99,
    year_price: 470,
    channel: 15,
    posts_per_month: 500,
    image_generation_count: 0,
    community_features: true,
    team_members: true,
    featured_by_gitroom: true,
    ai: false,
    import_from_channels: true,
    image_generator: false,
    public_api: true,
    webhooks: 30,
    autoPost: true,
    generate_videos: 0,
    clipping_minutes: 0,
    automation_runs: 10000,
  },
  ULTIMATE: {
    current: 'ULTIMATE',
    month_price: 99.99,
    year_price: 950,
    channel: 50,
    posts_per_month: 2000,
    image_generation_count: 0,
    community_features: true,
    team_members: true,
    featured_by_gitroom: true,
    ai: false,
    import_from_channels: true,
    image_generator: false,
    public_api: true,
    webhooks: 100,
    autoPost: true,
    generate_videos: 0,
    clipping_minutes: 0,
    automation_runs: 30000,
  },
};


export const subscriptionTrialDays = 7;

export const iosMonthlyProducts = {
  STANDARD: 'com.asstandard.monthly',
  PRO: 'com.aspremium.monthly',
  ULTIMATE: 'com.asprofessional.monthly',
} as const;

export function hasWritingAssistant(plan: PricingInnerInterface) {
  return plan.ai || ['PRO', 'ULTIMATE'].includes(plan.current);
}

export function getSubscriptionPlanFeatures(tier: string) {
  const plan = pricing[tier];
  return [
    { key: 'billing_channels', label: 'Connected social accounts', value: plan.channel ?? 0 },
    { key: 'billing_posts_per_month', label: 'Posts per month', value: plan.posts_per_month },
    { key: 'billing_publish_schedule', label: 'Drafts, scheduling, and publishing' },
    { key: 'billing_plan_signatures', label: 'Saved post signatures' },
    { key: 'billing_media_library_upload_limits', label: 'Media library · up to 10 MB per image or 1 GB per video' },
    ...(plan.team_members
      ? [{ key: 'billing_unlimited_team_members', label: 'Unlimited team members' }]
      : []),
    ...(hasWritingAssistant(plan)
      ? [{ key: 'billing_writing_assistant', label: 'Antares Social Agent for writing and scheduling' }]
      : []),
    ...(plan.public_api
      ? [{ key: 'billing_external_agent_mcp', label: 'Connect your own AI agent via MCP or API' }]
      : []),
  ];
}

export function getSubscriptionPlans() {
  return webMonthlyPlans.map((id) => ({
    id,
    name: webPlanLabels[id],
    webMonthlyUsd: pricing[id].month_price,
    iosProductId: iosMonthlyProducts[id],
    trialDays: subscriptionTrialDays,
    features: getSubscriptionPlanFeatures(id),
  }));
}
