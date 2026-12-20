"use client";

import { useState, type FormEvent } from "react";

interface InlineEditProps {
  label: string;
  initialValue: string;
  maxLength: number;
  prefix?: string;
  /** Returns an error to show, or null once saved. */
  onSave: (value: string) => Promise<string | null>;
  onCancel: () => void;
}

export default function InlineEdit({ label, initialValue, maxLength, prefix, onSave, onCancel }: InlineEditProps) {
  const [value, setValue] = useState(initialValue);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(await onSave(value).catch(() => "Could not reach the server. Please try again."));
    setSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} onKeyDown={(event) => event.key === "Escape" && onCancel()}>
      <div className="flex flex-wrap items-center gap-2">
        {prefix && <span className="text-sm text-muted">{prefix}</span>}
        <input
          aria-label={label}
          autoFocus
          onFocus={(event) => event.target.select()}
          value={value}
          maxLength={maxLength}
          onChange={(event) => setValue(event.target.value)}
          className="field field-small min-w-40 max-w-sm flex-1"
        />
        <button type="submit" disabled={saving} className="btn btn-primary btn-small">Save</button>
        <button type="button" onClick={onCancel} className="btn btn-quiet btn-small">Cancel</button>
      </div>
      {error && <p role="alert" className="mt-1.5 text-sm text-stamp">{error}</p>}
    </form>
  );
}
