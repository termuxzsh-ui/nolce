import { stringifyCsv } from "@/lib/csv";
import type { ListingInput } from "@/lib/etsy/types";
import { DESTINATION_RULES } from "./config";
import { createShopifyHandle, getPublicImageUrls } from "./format";

export type CsvExportOptions = {
  publish?: boolean;
};

const SHOPIFY_HEADERS = [
  "Handle",
  "Title",
  "Body (HTML)",
  "Type",
  "Tags",
  "Published",
  "Variant SKU",
  "Variant Inventory Qty",
  "Variant Price",
  "Image Src",
  "Status",
] as const;

const WOOCOMMERCE_HEADERS = [
  "Type",
  "SKU",
  "Name",
  "Published",
  "Description",
  "Regular price",
  "In stock?",
  "Stock",
  "Categories",
  "Tags",
  "Images",
  "Parent",
] as const;

function formatPrice(price: number): string {
  return Number.isFinite(price) ? price.toFixed(2) : "";
}

function htmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function descriptionAsHtml(value: string): string {
  return htmlEscape(value).replace(/\r\n|\r|\n/g, "<br>");
}

export function exportShopifyCsv(
  rows: readonly ListingInput[],
  options: CsvExportOptions = {},
): string {
  // TODO: Verify Shopify importer headers, Published values, and Status values against current docs.
  const publish = options.publish === true;
  const output: string[][] = [Array.from(SHOPIFY_HEADERS)];

  for (const row of rows) {
    const imageUrls = getPublicImageUrls(row);
    const images = imageUrls.length > 0 ? imageUrls : [""];
    images.forEach((imageUrl, index) => {
      if (index > 0) {
        output.push([createShopifyHandle(row), "", "", "", "", "", "", "", "", imageUrl, ""]);
        return;
      }
      output.push([
        createShopifyHandle(row),
        row.title,
        descriptionAsHtml(row.description),
        row.category || row.listingType,
        row.tags.join(", "),
        publish ? "TRUE" : "FALSE",
        row.sku,
        String(row.quantity),
        formatPrice(row.price),
        imageUrl,
        publish ? "active" : "draft",
      ]);
    });
  }

  return stringifyCsv(output);
}

export function exportWooCommerceCsv(
  rows: readonly ListingInput[],
  options: CsvExportOptions = {},
): string {
  // TODO: Verify WooCommerce's current headers and whether draft rows use Published 0 or -1.
  const output: string[][] = [Array.from(WOOCOMMERCE_HEADERS)];
  for (const row of rows) {
    const listingType = row.listingType.trim().toLowerCase();
    const type = row.parentSku?.trim()
      ? "variation"
      : listingType === "variable"
        ? "variable"
        : listingType === "variation" || listingType === "variant"
          ? "variation"
        : "simple";
    output.push([
      type,
      row.sku,
      row.title,
      options.publish ? "1" : DESTINATION_RULES.woocommerce_csv.unpublishedValue,
      row.description,
      formatPrice(row.price),
      row.quantity > 0 ? "1" : "0",
      String(row.quantity),
      row.category,
      row.tags.join(", "),
      getPublicImageUrls(row).join(", "),
      row.parentSku?.trim() ?? "",
    ]);
  }

  return stringifyCsv(output);
}

export function estimateUtf8CsvBytes(csv: string): number {
  return new TextEncoder().encode(csv).byteLength;
}

export function getShopifyHeaders(): readonly string[] {
  return SHOPIFY_HEADERS;
}

export function getWooCommerceHeaders(): readonly string[] {
  return WOOCOMMERCE_HEADERS;
}

