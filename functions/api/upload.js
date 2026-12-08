import { err, requireAdmin, csrfOK } from "./_lib.js";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/avif": "avif" };

/* magic-byte sniffing (audit M9): the client-declared Content-Type is never trusted;
   the stored/returned content type comes from what the bytes actually are */
function sniffType(buf) {
  const b = new Uint8Array(buf);
  const ascii = (s, o) => [...s].every((c, i) => b[o + i] === c.charCodeAt(0));
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (ascii("GIF8", 0)) return "image/gif";
  if (ascii("RIFF", 0) && ascii("WEBP", 8)) return "image/webp";
  if (ascii("ftyp", 4)) {
    const brand = String.fromCharCode(b[8], b[9], b[10], b[11]);
    if (brand.startsWith("avi") || brand.startsWith("AVIS")) return "image/avif";
  }
  return null;
}

export async function onRequestPost({ request, env }) {
  const { response } = await requireAdmin(request, env);
  if (response) return response;
  if (!csrfOK(request)) return err("CSRF check failed", 403);
  if (!env.IMAGES) return err("Image storage (R2) is not bound on this deployment", 503);

  let form;
  try { form = await request.formData(); } catch { return err("Expected multipart form data"); }
  const files = form.getAll("files").filter((f) => f && typeof f.arrayBuffer === "function");
  if (!files.length) return err("No files uploaded");
  if (files.length > 12) {
    /* explicit error instead of silently dropping the extras */
    return err("Too many files — upload at most 12 at a time", 413);
  }

  const uploaded = [];
  for (const file of files) {
    const declared = file.type || "image/jpeg";
    if (!ALLOWED[declared]) return err(`Unsupported file type: ${declared}. Use JPG, PNG, WEBP, GIF or AVIF.`, 415);
    const buf = await file.arrayBuffer();
    if (buf.byteLength > MAX_BYTES) return err(`${file.name || "File"} is larger than 5 MB`, 413);
    const real = sniffType(buf);
    if (!real || real !== declared) {
      return err(`${file.name || "File"}: content is not a valid ${declared.split("/")[1].toUpperCase()} file`, 415);
    }
    /* content-hash key: identical files dedupe to one R2 object (audit M8) */
    const digest = await crypto.subtle.digest("SHA-256", buf);
    const hash = [...new Uint8Array(digest).slice(0, 8)].map((x) => x.toString(16).padStart(2, "0")).join("");
    const key = `${hash}.${ALLOWED[declared]}`;
    if (!(await env.IMAGES.head(key))) {
      await env.IMAGES.put(key, buf, { httpMetadata: { contentType: real, cacheControl: "public, max-age=31536000, immutable" } });
    }
    uploaded.push({ key, url: `/api/img/${key}` });
  }
  return Response.json({ ok: true, uploaded });
}
