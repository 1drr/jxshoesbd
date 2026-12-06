import { err, requireAdmin, csrfOK } from "./_lib.js";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };

export async function onRequestPost({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);
  if (!env.IMAGES) return err("Image storage (R2) is not bound on this deployment", 503);

  let form;
  try { form = await request.formData(); } catch { return err("Expected multipart form data"); }
  const files = form.getAll("files").filter((f) => f && typeof f.arrayBuffer === "function");
  if (!files.length) return err("No files uploaded");

  const uploaded = [];
  for (const file of files.slice(0, 12)) {
    const type = file.type || "image/jpeg";
    const ext = ALLOWED[type];
    if (!ext) return err(`Unsupported file type: ${type}. Use JPG, PNG, WEBP, GIF or AVIF.`, 415);
    const buf = await file.arrayBuffer();
    if (buf.byteLength > MAX_BYTES) return err(`${file.name || "File"} is larger than 5 MB`, 413);
    const key = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    await env.IMAGES.put(key, buf, { httpMetadata: { contentType: type, cacheControl: "public, max-age=31536000, immutable" } });
    uploaded.push({ key, url: `/api/img/${key}` });
  }
  return Response.json({ ok: true, uploaded });
}
