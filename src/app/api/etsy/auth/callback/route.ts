export async function GET(): Promise<Response> {
  // TODO: Validate OAuth state, exchange the code with PKCE, and persist tokens via encrypted cookies.
  return Response.json(
    {
      connected: false,
      message: "Etsy OAuth callback is a placeholder until the Developer Portal contract is verified.",
    },
    { status: 501 },
  );
}
