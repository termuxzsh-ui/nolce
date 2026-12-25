import "server-only";

import { randomInt, randomUUID } from "node:crypto";
import type { ListingInput, UploadResponse } from "./types";

export class EtsyClientError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
  ) {
    super(message);
    this.name = "EtsyClientError";
  }
}

export async function uploadListing(
  listing: ListingInput,
): Promise<UploadResponse> {
  if (process.env.ETSY_MOCK_MODE === "true") {
    await new Promise((resolve) => setTimeout(resolve, randomInt(400, 901)));

    if (listing.sku.toUpperCase().includes("FAIL") || Math.random() < 0.15) {
      throw new EtsyClientError("Simulated Etsy upload failure. Try again.", true);
    }

    const listingId = randomUUID().replace(/-/g, "").slice(0, 12);
    return {
      success: true,
      sku: listing.sku,
      listingId,
      draftUrl: `https://example.invalid/mock-listings/${listingId}`,
      retryable: false,
    };
  }

  // TODO: Verify the current Etsy Open API v3 base URL, listing endpoint, auth headers,
  // required fields, and response format against Etsy Developer Portal docs.
  throw new EtsyClientError(
    "Live Etsy uploads are not configured. Verify the Etsy API contract first.",
    false,
  );
}
