"use client";

/* Toast + confirm-dialog host (audit L14): one component mounted in AdminApp renders
   all notifications and the promise-based confirm dialog for every admin section. */

import { useEffect, useRef, useState } from "react";

const KIND_STYLES = {
  error: "border-red-200 bg-red-50 text-red-800",
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  info: "border-neutral-200 bg-white text-neutral-800",
};

const ICONS = {
  error: "M12 8v5m0 3.5h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z",
  success: "m5 13 4 4L19 7",
  info: "M12 8h.01M12 11v5m0 3.5h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z",
};

export default function ToastHost() {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const seq = useRef(0);

  useEffect(() => {
    function onToast(e) {
      const id = ++seq.current;
      setToasts((prev) => [...prev.slice(-3), { id, ...e.detail }]);
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4200);
    }
    function onConfirm(e) {
      setConfirmState(e.detail);
    }
    window.addEventListener("jx-toast", onToast);
    window.addEventListener("jx-confirm", onConfirm);
    return () => {
      window.removeEventListener("jx-toast", onToast);
      window.removeEventListener("jx-confirm", onConfirm);
    };
  }, []);

  function closeConfirm(result) {
    if (confirmState?.resolve) confirmState.resolve(result);
    setConfirmState(null);
  }

  /* Escape dismisses the confirm dialog */
  useEffect(() => {
    if (!confirmState) return;
    const onKey = (e) => { if (e.key === "Escape") closeConfirm(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }); // re-attached each render while open — cheap and always fresh

  return (
    <>
      {/* toasts */}
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-[70] flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`animate-fade-up pointer-events-auto flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold shadow-lg ${KIND_STYLES[t.kind] || KIND_STYLES.info}`}
          >
            <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d={ICONS[t.kind] || ICONS.info} />
            </svg>
            <span className="min-w-0 flex-1">{t.message}</span>
          </div>
        ))}
      </div>

      {/* confirm dialog */}
      {confirmState && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4" onClick={() => closeConfirm(false)}>
          <div
            role="dialog" aria-modal="true" aria-label={confirmState.title}
            className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-base font-extrabold text-neutral-950">{confirmState.title}</p>
            <p className="mt-1.5 text-sm text-neutral-600">{confirmState.message}</p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                onClick={() => closeConfirm(false)}
                className="rounded-full border border-neutral-300 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-neutral-600 transition hover:bg-neutral-50"
              >
                Cancel
              </button>
              <button
                autoFocus
                onClick={() => closeConfirm(true)}
                className={`rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition ${
                  confirmState.danger ? "bg-red-700 hover:bg-red-600" : "bg-neutral-950 hover:bg-red-700"
                }`}
              >
                {confirmState.action}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
