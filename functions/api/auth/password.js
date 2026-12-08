import { json, err, requireCustomer, verifyPassword, hashPassword } from "../_lib.js";

/* Customer: change password (requires the current one). */
export async function onRequestPost({ request, env }) {
  const { account, response } = await requireCustomer(request, env);
  if (response) return response;

  let body;
  try { body = await request.json(); } catch { return err("Invalid body"); }
  const current = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const next = typeof body?.newPassword === "string" ? body.newPassword : "";

  if (!current) return err("Enter your current password");
  if (next.length < 6 || next.length > 200) return err("New password must be at least 6 characters");
  if (!(await verifyPassword(current, account.password_hash))) return err("Current password is incorrect", 401);

  const hash = await hashPassword(next);
  await env.DB.prepare("UPDATE user_accounts SET password_hash = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(hash, account.id).run();
  return json({ ok: true });
}
