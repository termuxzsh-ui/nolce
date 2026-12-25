import { ETSY_LISTING_CONFIG } from "@/lib/etsy/config";
import { featureFlags } from "@/lib/site-config";
import type { DestinationId, DestinationMetadata } from "./types";

// TODO: Verify all destination limits and importer rules against current official documentation.
export const DESTINATION_RULES = {
  etsy_fast_copy: {
    titleMaxLength: ETSY_LISTING_CONFIG.maxTitleLength,
    tagMaxCount: ETSY_LISTING_CONFIG.maxTagCount,
    tagMaxLength: ETSY_LISTING_CONFIG.maxTagLength,
  },
  shopify_csv: {
    // TODO: Verify Shopify's current tag limit and CSV import file-size guidance.
    tagMaxCount: 250,
    csvWarningBytes: 15 * 1024 * 1024,
  },
  woocommerce_csv: {
    // TODO: Verify current WooCommerce CSV field and unpublished-value requirements.
    unpublishedValue: "0",
  },
  etsy_api: {
    titleMaxLength: ETSY_LISTING_CONFIG.maxTitleLength,
    tagMaxCount: ETSY_LISTING_CONFIG.maxTagCount,
    tagMaxLength: ETSY_LISTING_CONFIG.maxTagLength,
  },
} as const;

export const DESTINATIONS: Record<DestinationId, DestinationMetadata> = {
  etsy_fast_copy: {
    id: "etsy_fast_copy",
    label: "Etsy Fast-Copy",
    badge: "Available",
    description: "Copy validated listing details into Etsy manually.",
    accent: "cyan",
    availability: "live",
    ruleSummary:
      "Etsy title and tag checks; local image matches stay in this browser for manual upload.",
  },
  shopify_csv: {
    id: "shopify_csv",
    label: "Shopify CSV",
    badge: "Available",
    description: "Export a product CSV for Shopify's native importer.",
    accent: "indigo",
    availability: "live",
    ruleSummary:
      "Creates a URL handle, checks public HTTPS image URLs, and defaults exports to draft.",
  },
  woocommerce_csv: {
    id: "woocommerce_csv",
    label: "WooCommerce CSV",
    badge: "Available",
    description: "Export a product CSV for WooCommerce's native importer.",
    accent: "magenta",
    availability: "live",
    ruleSummary:
      "Checks product name, price, categories, tags, and HTTPS image URLs; exports unpublished by default.",
  },
  etsy_api: {
    id: "etsy_api",
    label: "Etsy API",
    badge: featureFlags.etsyApiEnabled ? "Preview enabled" : "Coming Soon",
    description: "Direct multi-seller publishing is gated pending Etsy approval.",
    accent: "violet",
    availability: "coming_soon",
    ruleSummary:
      "Preview only. Direct multi-seller OAuth publishing is not enabled in this build.",
    featureEnabled: featureFlags.etsyApiEnabled,
  },
};

export function getDestination(destinationId: DestinationId): DestinationMetadata {
  return DESTINATIONS[destinationId];
}

