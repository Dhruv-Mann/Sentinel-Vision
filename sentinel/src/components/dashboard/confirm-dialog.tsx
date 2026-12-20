"use client";

import { useEffect, useRef } from "react";

interface ConfirmDialogProps {
  title: string;
  text: string;
  confirmLabel: string;
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Uses the native <dialog>, which traps focus and closes on Escape by itself. */
export default function ConfirmDialog({
  title,
  text,
  confirmLabel,
  busy,
  error,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-[3px] bg-sheet p-6 text-ink shadow-sheet"
    >
      <h2 id="confirm-title" className="break-words text-2xl">{title}</h2>
      <p className="mt-2 leading-relaxed text-muted">{text}</p>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-stamp">{error}</p>}
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" disabled={busy} onClick={onCancel} className="btn btn-quiet">Cancel</button>
        <button type="button" disabled={busy} onClick={onConfirm} className="btn btn-danger">
          {busy ? "One moment…" : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
