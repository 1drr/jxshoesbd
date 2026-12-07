/* Admin API client — same-origin fetch with CSRF header */

/* Any 401 (expired session, logged-out in another tab) notifies AdminApp so it can
   show the Login view while preserving section state (audit H2). */
function notifyUnauth() {
  try { window.dispatchEvent(new CustomEvent("jx-admin-unauth")); } catch { /* SSR */ }
}

export async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    credentials: "same-origin",
    headers: { "X-Admin-CSRF": "1", ...(opts.body && !(opts.body instanceof FormData) ? { "Content-Type": "application/json" } : {}), ...opts.headers },
  });
  let data = {};
  try { data = await res.json(); } catch { /* non-json */ }
  if (!res.ok || data.ok === false) {
    if (res.status === 401) notifyUnauth();
    const e = new Error(data.error || `Request failed (${res.status})`);
    e.status = res.status;
    throw e;
  }
  return data;
}

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
const MAX_MB = 5;

/* client-side pre-check (audit L19): fail fast before the upload round-trip */
export function precheckFiles(files) {
  const problems = [];
  for (const f of files) {
    if (!ALLOWED_TYPES.includes(f.type)) problems.push(`${f.name}: unsupported type — use JPG, PNG, WEBP, GIF or AVIF`);
    else if (f.size > MAX_MB * 1024 * 1024) problems.push(`${f.name}: larger than ${MAX_MB} MB`);
  }
  return problems;
}

export const uploadImages = async (files) => {
  const problems = precheckFiles(files);
  if (problems.length) throw new Error(problems[0]);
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

/* ── toast + confirm (audit L14): styled replacements for alert()/confirm() ── */

export function notify(message, kind = "error") {
  try { window.dispatchEvent(new CustomEvent("jx-toast", { detail: { message, kind } })); } catch { /* SSR */ }
}

/* Promise-based confirm dialog; host component renders it (mounted in AdminApp). */
export function confirmDialog(message, { title = "Are you sure?", danger = false, action = "Confirm" } = {}) {
  return new Promise((resolve) => {
    try {
      window.dispatchEvent(new CustomEvent("jx-confirm", { detail: { message, title, danger, action, resolve } }));
    } catch {
      resolve(window.confirm(message)); // non-browser fallback
    }
  });
}
