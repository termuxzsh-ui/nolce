import type { ListingInput } from "@/lib/etsy/types";

export type DestinationId =
  | "etsy_fast_copy"
  | "shopify_csv"
  | "woocommerce_csv"
  | "etsy_api";

export type DestinationAvailability = "live" | "coming_soon";
export type DestinationAccent = "cyan" | "indigo" | "violet" | "magenta";

export type DestinationMetadata = {
  id: DestinationId;
  label: string;
  badge: string;
  description: string;
  accent: DestinationAccent;
  availability: DestinationAvailability;
  ruleSummary: string;
  featureEnabled?: boolean;
};

export type ValidationField =
  | keyof ListingInput
  | "images"
  | "handle"
  | "status";

export type ValidationIssue = {
  severity: "error" | "warning";
  field: ValidationField;
  message: string;
};

export type RowValidationResult = {
  status: "ready" | "warning" | "error";
  issues: ValidationIssue[];
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
};

