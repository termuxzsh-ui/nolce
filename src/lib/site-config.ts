export const featureFlags = {
  etsyApiEnabled: process.env.NEXT_PUBLIC_ETSY_API_ENABLED === "true",
  etsyMockQueueEnabled: process.env.NEXT_PUBLIC_ETSY_MOCK_UI === "true",
} as const;

export const siteConfig = {
  appName: "Nolce",
  supportEmail:
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "support@your-domain.com",
  // TODO: Update this date when the Privacy Policy or Terms change.
  lastUpdatedDate: "December 24, 2026",
} as const;

