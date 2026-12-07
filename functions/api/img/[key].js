export async function onRequestGet({ env, params }) {
  if (!env.IMAGES) return new Response("Not configured", { status: 503 });
  const key = params.key;
  if (!key || key.length > 200 || !/^[a-z0-9][a-z0-9-]*\.(jpg|png|webp|gif|avif)$/i.test(key)) {
    return new Response("Not found", { status: 404 });
  }
  const obj = await env.IMAGES.get(key);
  if (!obj) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("X-Content-Type-Options", "nosniff");
  return new Response(obj.body, { headers });
}
