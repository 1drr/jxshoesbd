/* Admin API client — same-origin fetch with CSRF header */
export async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    credentials: "same-origin",
    headers: { "X-Admin-CSRF": "1", ...(opts.body && !(opts.body instanceof FormData) ? { "Content-Type": "application/json" } : {}), ...opts.headers },
  });
  let data = {};
  try { data = await res.json(); } catch { /* non-json */ }
  if (!res.ok || data.ok === false) {
    const e = new Error(data.error || `Request failed (${res.status})`);
    e.status = res.status;
    throw e;
  }
  return data;
}

export const uploadImages = async (files) => {
  const fd = new FormData();
  for (const f of files) fd.append("files", f);
  const { uploaded } = await api("/api/upload", { method: "POST", body: fd });
  return uploaded; // [{key, url}]
};

export const tk = (n) => `Tk ${Number(n || 0).toLocaleString("en-US")}`;

export const STATUS_COLORS = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  confirmed: "bg-blue-100 text-blue-800 border-blue-200",
  shipped: "bg-indigo-100 text-indigo-800 border-indigo-200",
  delivered: "bg-emerald-100 text-emerald-800 border-emerald-200",
  cancelled: "bg-red-100 text-red-700 border-red-200",
};

export const STATUS_LABEL = { pending: "Pending", confirmed: "Confirmed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled" };
