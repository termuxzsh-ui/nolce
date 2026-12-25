import { ListingInputSchema } from "@/lib/etsy/types";
import { EtsyClientError, uploadListing } from "@/lib/etsy/client";
import { getEtsySessionToken } from "@/lib/session";

// TODO: Check host request-body size and function timeout limits before adding image binaries.
export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { success: false, error: "Request body must be valid JSON.", retryable: false },
      { status: 400 },
    );
  }

  const payload = ListingInputSchema.safeParse(body);
  if (!payload.success) {
    return Response.json(
      {
        success: false,
        error: "The listing payload is invalid.",
        details: payload.error.issues.map((issue) => issue.message),
        retryable: false,
      },
      { status: 400 },
    );
  }

  if (payload.data.targetState === "active") {
    const objectBody =
      typeof body === "object" && body !== null
        ? (body as Record<string, unknown>)
        : {};
    if (objectBody.confirmActive !== true) {
      return Response.json(
        {
          success: false,
          sku: payload.data.sku,
          error: "Explicit confirmation is required for active listings.",
          retryable: false,
        },
        { status: 400 },
      );
    }
  }

  if (process.env.ETSY_MOCK_MODE !== "true") {
    try {
      const token = await getEtsySessionToken();
      if (!token) {
        return Response.json(
          {
            success: false,
            sku: payload.data.sku,
            error: "Connect an Etsy account before uploading.",
            retryable: false,
          },
          { status: 401 },
        );
      }
    } catch (error) {
      return Response.json(
        {
          success: false,
          sku: payload.data.sku,
          error: error instanceof Error ? error.message : "Could not read the Etsy session.",
          retryable: false,
        },
        { status: 500 },
      );
    }
  }

  try {
    const result = await uploadListing(payload.data);
    return Response.json(result);
  } catch (error) {
    const clientError =
      error instanceof EtsyClientError
        ? error
        : new EtsyClientError("Unexpected Etsy upload error.", false);
    return Response.json(
      {
        success: false,
        sku: payload.data.sku,
        error: clientError.message,
        retryable: clientError.retryable,
      },
      { status: clientError.retryable ? 503 : 500 },
    );
  }
}
