import { json, err, requireCustomer, publicUser } from "../_lib.js";

const CITIES = new Set(["Dhaka", "Chattogram", "Sylhet", "Khulna", "Rajshahi", "Barishal", "Rangpur", "Other"]);

/* Customer: update profile fields (email is the login id — not editable). */
export async function onRequestPatch({ request, env }) {
  const { account, response } = await requireCustomer(request, env);
  if (response) return response;

  let body;
  try { body = await request.json(); } catch { return err("Invalid body"); }

  const name = String(body?.name ?? account.name).trim();
  const phone = String(body?.phone ?? account.phone ?? "").trim();
  const gender = String(body?.gender ?? account.gender ?? "").trim();
  const dob = String(body?.dob ?? account.dob ?? "").trim();
  const address = String(body?.address ?? account.address ?? "").trim();
  const city = String(body?.city ?? account.city ?? "Dhaka").trim();

  if (name.length < 3 || name.length > 80) return err("Enter your full name (min. 3 characters)");
  if (phone && !/^01[3-9]\d{8}$/.test(phone)) return err("Enter a valid BD mobile number (01XXXXXXXXX)");
  if (gender && !["Male", "Female", "Other"].includes(gender)) return err("Invalid gender");
  if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return err("Invalid date of birth");
  if (address.length > 300) return err("Address is too long");
  if (!CITIES.has(city)) return err("Invalid city");

  await env.DB.prepare(
    `UPDATE user_accounts SET name = ?, phone = ?, gender = ?, dob = ?, address = ?, city = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).bind(name, phone, gender, dob, address, city, account.id).run();

  const row = await env.DB.prepare("SELECT * FROM user_accounts WHERE id = ?").bind(account.id).first();
  return json({ ok: true, user: publicUser(row) });
}
