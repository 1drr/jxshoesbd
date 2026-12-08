import { json, requireCustomer, publicUser } from "../_lib.js";

/* Public: who is signed in? Signed-out is a normal state — 200 with user:null. */
export async function onRequestGet({ request, env }) {
  if (!env.DB || !env.SESSION_SECRET) {
    return json({ ok: true, user: null, live: false });
  }
  const { account, response } = await requireCustomer(request, env);
  if (response) {
    if (response.status === 401) return json({ ok: true, user: null });
    return response;
  }
  return json({ ok: true, user: publicUser(account) });
}
