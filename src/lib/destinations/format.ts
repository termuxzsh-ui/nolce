import type { ListingInput } from "@/lib/etsy/types";

export function createShopifyHandle(row: ListingInput): string {
  const source = row.handle?.trim() || row.sku.trim() || row.title;
  const handle = source
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return handle || "product";
}

export function getPublicImageUrls(row: ListingInput): string[] {
  return row.imageUrls.filter((imageUrl) => {
    try {
      return new URL(imageUrl).protocol === "https:";
    } catch {
      return false;
    }
  });
}

