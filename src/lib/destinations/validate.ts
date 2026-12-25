import { z } from "zod";
import type { ListingInput } from "@/lib/etsy/types";
import { DESTINATION_RULES } from "./config";
import { createShopifyHandle, getPublicImageUrls } from "./format";
import type {
  DestinationId,
  RowValidationResult,
  ValidationField,
  ValidationIssue,
} from "./types";

const BASE_LISTING_SCHEMA = z.object({
  title: z.string().trim().min(1, "Add a title."),
  description: z.string().trim().min(1, "Add a description."),
  price: z.number().finite().positive("Price must be greater than zero."),
  quantity: z.number().int().nonnegative("Quantity must be zero or more."),
  tags: z.array(z.string().trim().min(1)),
});

function addIssue(
  issues: ValidationIssue[],
  severity: ValidationIssue["severity"],
  field: ValidationField,
  message: string,
): void {
  issues.push({ severity, field, message });
}

function isValidationField(value: string): value is ValidationField {
  return [
    "sku",
    "handle",
    "parentSku",
    "title",
    "description",
    "price",
    "quantity",
    "tags",
    "materials",
    "category",
    "shippingProfile",
    "imageUrls",
    "listingType",
    "targetState",
    "images",
    "status",
  ].includes(value);
}

function hasOnlyPublicHttpsImages(row: ListingInput): boolean {
  return (
    row.imageUrls.length > 0 &&
    getPublicImageUrls(row).length === row.imageUrls.length
  );
}

function validateDestinationFields(
  row: ListingInput,
  destinationId: DestinationId,
  matchedLocalImages: readonly string[],
  issues: ValidationIssue[],
): void {
  if (destinationId === "etsy_fast_copy" || destinationId === "etsy_api") {
    const rules =
      destinationId === "etsy_fast_copy"
        ? DESTINATION_RULES.etsy_fast_copy
        : DESTINATION_RULES.etsy_api;

    if (!row.sku.trim()) addIssue(issues, "error", "sku", "Add a SKU.");
    if (row.title.length > rules.titleMaxLength) {
      addIssue(
        issues,
        "error",
        "title",
        `Title must be ${rules.titleMaxLength} characters or fewer.`,
      );
    }
    if (row.tags.length > rules.tagMaxCount) {
      addIssue(
        issues,
        "error",
        "tags",
        `Use ${rules.tagMaxCount} tags or fewer.`,
      );
    }
    if (row.tags.some((tag) => tag.length > rules.tagMaxLength)) {
      addIssue(
        issues,
        "error",
        "tags",
        `Each tag must be ${rules.tagMaxLength} characters or fewer.`,
      );
    }
    if (row.targetState === "active") {
      addIssue(
        issues,
        "warning",
        "targetState",
        "Active listings may publish publicly. Draft is the safe default.",
      );
    }
    if (matchedLocalImages.length > 0) {
      addIssue(
        issues,
        "warning",
        "images",
        "Local images matched. Drag these files into Etsy manually.",
      );
    }
    if (destinationId === "etsy_api") {
      addIssue(
        issues,
        "warning",
        "status",
        "Direct Etsy API publishing is coming soon and is not available in this build.",
      );
    }
    return;
  }

  if (destinationId === "shopify_csv") {
    const rules = DESTINATION_RULES.shopify_csv;
    if (row.tags.length > rules.tagMaxCount) {
      addIssue(
        issues,
        "error",
        "tags",
        `Use ${rules.tagMaxCount} tags or fewer (provisional; verify Shopify's current importer limit).`,
      );
    }
    if (!row.handle?.trim()) {
      addIssue(
        issues,
        "warning",
        "handle",
        `Handle will be generated as "${createShopifyHandle(row)}".`,
      );
    }
    if (!row.category.trim()) {
      addIssue(
        issues,
        "warning",
        "category",
        "The Shopify Type column will use the listing type because category is blank.",
      );
    }
    if (row.targetState === "active") {
      addIssue(
        issues,
        "warning",
        "targetState",
        "Active status may make this product available after import.",
      );
    }
    if (
      matchedLocalImages.length > 0 &&
      !hasOnlyPublicHttpsImages(row)
    ) {
      addIssue(
        issues,
        "warning",
        "images",
        "Matched local files cannot be imported from this CSV. Add public HTTPS image URLs.",
      );
    } else if (
      row.imageUrls.length > 0 &&
      !hasOnlyPublicHttpsImages(row)
    ) {
      addIssue(
        issues,
        "warning",
        "imageUrls",
        "Shopify image URLs should be public HTTPS URLs.",
      );
    }
    return;
  }

  if (!row.sku.trim()) {
    addIssue(
      issues,
      "warning",
      "sku",
      "A SKU is recommended for product updates and variation linking.",
    );
  }
  if (!row.category.trim()) {
    addIssue(
      issues,
      "warning",
      "category",
      "Add a WooCommerce category or assign one during import.",
    );
  }

  if (
    ["variation", "variant"].includes(row.listingType.toLowerCase()) &&
    !row.parentSku?.trim()
  ) {
    addIssue(
      issues,
      "error",
      "parentSku",
      "Add the parent SKU before exporting a WooCommerce variation.",
    );
  }

  const categories = row.category.split(",").map((value) => value.trim());
  if (categories.some((category) => category.length === 0)) {
    addIssue(
      issues,
      "warning",
      "category",
      "Remove empty category entries or separate categories with commas.",
    );
  }
  if (row.targetState === "active") {
    addIssue(
      issues,
      "warning",
      "targetState",
      "This export is unpublished by default. Confirm before publishing in WooCommerce.",
    );
  }
  if (
    matchedLocalImages.length > 0 &&
    !hasOnlyPublicHttpsImages(row)
  ) {
    addIssue(
      issues,
      "warning",
      "images",
      "Matched local files cannot be imported from this CSV. Add public HTTPS image URLs.",
    );
  } else if (row.imageUrls.length > 0 && !hasOnlyPublicHttpsImages(row)) {
    addIssue(
      issues,
      "warning",
      "imageUrls",
      "WooCommerce image URLs should be public HTTPS URLs.",
    );
  }
}

export function validateRowForDestination(
  row: ListingInput,
  destinationId: DestinationId,
  matchedLocalImages: readonly string[],
): RowValidationResult {
  const issues: ValidationIssue[] = [];
  const baseResult = BASE_LISTING_SCHEMA.safeParse(row);

  if (!baseResult.success) {
    for (const issue of baseResult.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string" && isValidationField(field)) {
        addIssue(issues, "error", field, issue.message);
      }
    }
  }

  validateDestinationFields(row, destinationId, matchedLocalImages, issues);
  const errors = issues.filter((issue) => issue.severity === "error");
  const warnings = issues.filter((issue) => issue.severity === "warning");

  return {
    status: errors.length > 0 ? "error" : warnings.length > 0 ? "warning" : "ready",
    issues,
    errors,
    warnings,
  };
}

