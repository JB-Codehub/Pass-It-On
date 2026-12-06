"use client";

import { useState } from "react";
import { Icon } from "../administration/shop-shell";

export function SaveButton({
  title,
  saved,
  change,
  compact = false,
}: {
  title: string;
  saved: boolean;
  change: (saved: boolean) => Promise<void>;
  compact?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={compact ? "saveItemButton saveItemCompact" : "saveItemButton"}
      aria-label={"Save " + title}
      aria-pressed={saved}
      title={saved ? "Remove from saved items" : "Save item"}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await change(!saved);
        } finally {
          setBusy(false);
        }
      }}
    >
      <Icon name="heart" />
      {!compact && (saved ? "Saved" : "Save item")}
    </button>
  );
}
