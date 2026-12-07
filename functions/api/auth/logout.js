import { clearCookie, clearUserCookie } from "../_lib.js";

/* Public: sign out — clears BOTH the admin and the customer session cookies
   (whichever exists) in a single response. */
export async function onRequestPost() {
  const headers = new Headers({ "Content-Type": "application/json", "Cache-Control": "no-store" });
  headers.append("Set-Cookie", clearCookie());
  headers.append("Set-Cookie", clearUserCookie());
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
}
