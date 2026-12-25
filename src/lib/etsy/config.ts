// TODO: Verify these listing limits and defaults against current Etsy Developer Portal docs.
export const ETSY_LISTING_CONFIG = {
  maxTitleLength: 140,
  maxTagCount: 13,
  maxTagLength: 20,
  defaultCurrency: "USD",
  delayBetweenRequestsMs: 1000,
  retryCount: 2,
} as const;
