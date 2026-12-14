"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Upload } from "./portal-media";
import type { OwnedPost, Send } from "./portal-types";

export type ListingFields = {
  title: string;
  description: string;
  condition: string;
  categoryId: string;
  priceType: string;
  amount: string;
  availableFrom: string;
  availableUntil: string;
  collectBy: string;
  globalMarketplace: boolean;
};
export type WorkingDraft = {
  id: string;
  version: number;
  listing_id: string | null;
  listing_version: number | null;
  fields: ListingFields;
  media: Upload[];
};

export function useWorkingDraft(
  existing: OwnedPost | undefined,
  recovered: WorkingDraft | undefined,
  initial: ListingFields,
  fields: ListingFields,
  files: Upload[],
  communityId: string | null,
  send: Send,
) {
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "failed">(
    recovered ? "saved" : "idle",
  );
  const [id] = useState(() => recovered?.id ?? crypto.randomUUID());
  const saved = useRef({
    version: recovered?.version ?? 0,
    signature: JSON.stringify(initial),
    files,
  });
  const queue = useRef(Promise.resolve(true));
  const timer = useRef<number | undefined>(undefined);
  const signature = JSON.stringify(fields);
  const write = useCallback(
    (next: string, media: Upload[]) => {
      const task = queue.current.then(async () => {
        const current = saved.current;
        if (current.signature === next && current.files === media) return true;
        setStatus("saving");
        const result = await send({
          operation: "save-compose-draft",
          communityId,
          id,
          version: current.version,
          listingId: existing?.id,
          listingVersion: existing?.version,
          fields: JSON.parse(next),
          ...(current.files === media ? {} : { media }),
        });
        if (!result?.version) {
          setStatus("failed");
          return false;
        }
        saved.current = {
          version: result.version,
          signature: next,
          files: media,
        };
        setStatus("saved");
        return true;
      });
      queue.current = task;
      return task;
    },
    [communityId, existing?.id, existing?.version, id, send],
  );

  useEffect(() => {
    timer.current = window.setTimeout(() => void write(signature, files), 500);
    return () => window.clearTimeout(timer.current);
  }, [signature, files, write]);

  async function flush(values: ListingFields) {
    window.clearTimeout(timer.current);
    if (!(await write(JSON.stringify(values), files))) return null;
    const version = saved.current.version;
    return version ? { id, version } : undefined;
  }
  return { status, flush };
}
