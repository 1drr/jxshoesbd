import { json, err, requireAdmin } from "../_lib.js";

export async function onRequestGet({ request, env }) {
  const { session, response } = await requireAdmin(request, env);
  if (response) return err("Unauthorized", 401);
  return json({ ok: true, user: { name: "Admin", sub: session.sub } });
}
