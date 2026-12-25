export async function GET(): Promise<Response> {
  // TODO: Confirm Etsy OAuth authorization URL, scopes, PKCE requirements, and state handling.
  return Response.json(
    {
      connected: false,
      message: "Etsy OAuth is not configured yet. Verify the Developer Portal contract first.",
    },
    { status: 501 },
  );
}
