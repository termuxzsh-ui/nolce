import { z } from "zod";
import { ETSY_LISTING_CONFIG } from "./config";

export const ListingInputSchema = z.object({
  sku: z.string().trim().min(1, "Add a SKU."),
  handle: z.string().optional(),
  parentSku: z.string().optional(),
  title: z
    .string()
    .trim()
    .min(1, "Add a title.")
    .max(ETSY_LISTING_CONFIG.maxTitleLength, "Title is too long."),
  description: z.string().trim().min(1, "Add a description."),
  price: z.number().finite().positive("Price must be greater than zero."),
  quantity: z.number().int().nonnegative("Quantity must be zero or more."),
  tags: z
    .array(z.string().trim().min(1))
    .max(ETSY_LISTING_CONFIG.maxTagCount, "There are too many tags.")
    .refine(
      (tags) => tags.every((tag) => tag.length <= ETSY_LISTING_CONFIG.maxTagLength),
      "One or more tags are too long.",
    ),
  materials: z.array(z.string().trim()),
  category: z.string(),
  shippingProfile: z.string(),
  imageUrls: z.array(z.string()),
  listingType: z.string(),
  targetState: z.enum(["draft", "active"]),
});

export type ListingInput = z.infer<typeof ListingInputSchema>;
export type CsvField = keyof ListingInput;

export type ListingValidation = {
  status: "ready" | "warning" | "error";
  errors: string[];
  warnings: string[];
};

export const UploadResponseSchema = z.discriminatedUnion("success", [
  z.object({
    success: z.literal(true),
    sku: z.string(),
    listingId: z.string(),
    draftUrl: z.string(),
    retryable: z.literal(false),
  }),
  z.object({
    success: z.literal(false),
    sku: z.string(),
    error: z.string(),
    retryable: z.boolean(),
  }),
]);

export type UploadResponse = z.infer<typeof UploadResponseSchema>;

export type StagedProduct = {
  id: string;
  listing: ListingInput;
  fastCopyListed: boolean;
  uploadResult?: UploadResponse;
  uploadAttempts?: number;
};

export type StoredBatch = {
  id: "active";
  products: StagedProduct[];
  updatedAt: string;
};

export const CSV_FIELDS: readonly CsvField[] = [
  "sku",
  "handle",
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
  "parentSku",
  "targetState",
];

export const CSV_FIELD_LABELS: Record<CsvField, string> = {
  sku: "SKU",
  handle: "Handle",
  title: "Title",
  description: "Description",
  price: "Price",
  quantity: "Quantity",
  tags: "Tags",
  materials: "Materials",
  category: "Category",
  shippingProfile: "Shipping profile",
  imageUrls: "Image URLs",
  listingType: "Listing type",
  parentSku: "Parent SKU",
  targetState: "Target state",
};

export function validateListing(listing: ListingInput): ListingValidation {
  const parsed = ListingInputSchema.safeParse(listing);
  const errors = parsed.success
    ? []
    : parsed.error.issues.map((issue) => issue.message);
  const warnings: string[] = [];

  if (listing.targetState === "active") {
    warnings.push("Active listings publish live; review before uploading.");
  }
  if (!listing.category.trim()) {
    warnings.push("Add a category before publishing.");
  }
  if (!listing.shippingProfile.trim()) {
    warnings.push("Choose a shipping profile before publishing.");
  }

  return {
    status: errors.length > 0 ? "error" : warnings.length > 0 ? "warning" : "ready",
    errors,
    warnings,
  };
}
