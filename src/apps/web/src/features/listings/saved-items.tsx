"use client";

import { useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { Feedback } from "../feedback/feedback";
import { Tiles } from "./browse";
import { Gallery } from "./gallery";
import { SaveButton } from "./save-button";
import { displayTime } from "./pickup";
import type { Product, Send, Workspace } from "./portal-types";

type Props = {
  data: Workspace;
  send: Send;
  browse: () => void;
  contact: (id: string, mode: "Chat" | "Appointment" | "Reservation") => void;
};
type Entry = { listing_id: string; saved_at: string; item: Product | null };
type Page = { items: Entry[]; hasNext: boolean };

class SavedItemsError extends Error {
  constructor(readonly status: number) {
    super("Saved items unavailable.");
  }
}

export function SavedItems(props: Props) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <Collection {...props} />
    </QueryClientProvider>
  );
}

function Collection({ data, send, browse, contact }: Props) {
  const [page, setPage] = useState(1);
  const [selected, select] = useState<string>();
  const [removing, setRemoving] = useState<string>();
  const result = useQuery<Page, SavedItemsError>({
    queryKey: ["saved-items", data.scope, page],
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await fetch("/api/v1/favorites?page=" + page, {
        cache: "no-store",
        signal,
      });
      if (!response.ok) throw new SavedItemsError(response.status);
      return response.json();
    },
  });
  const denied = result.error?.status === 401 || result.error?.status === 403;
  const entries = denied ? [] : (result.data?.items ?? []);
  const selectedItem = entries.find(
    (entry) => entry.listing_id === selected,
  )?.item;
  const available = entries.flatMap(({ item }) => (item ? [item] : []));
  const unavailable = entries.filter(({ item }) => !item);

  async function remove(id: string) {
    setRemoving(id);
    try {
      if (
        !(await send({
          operation: "set-saved-item",
          communityId: data.scope,
          listingId: id,
          saved: false,
        }))
      )
        return;
      if (id === selected) select(undefined);
      if (entries.length === 1 && page > 1) setPage(page - 1);
      await result.refetch();
    } finally {
      setRemoving(undefined);
    }
  }

  if (selectedItem)
    return (
      <>
        <button className="backLink" onClick={() => select(undefined)}>
          ‹ Back to saved items
        </button>
        <Gallery
          key={selectedItem.id}
          item={selectedItem}
          bookmark={
            <SaveButton
              title={selectedItem.title}
              saved
              change={() => remove(selectedItem.id)}
            />
          }
          contact={
            data.mine?.some((post) => post.id === selectedItem.id)
              ? undefined
              : (mode) => contact(selectedItem.id, mode)
          }
        />
      </>
    );

  return (
    <section>
      <div className="demoHeading">
        <h1>Saved items</h1>
        <button className="outlineAction" onClick={browse}>
          Browse marketplace
        </button>
      </div>
      <Feedback tone="warning">
        {result.isRefetchError && !denied && (
          <>
            Couldn’t refresh saved items. Showing the last loaded collection.{" "}
            <button onClick={() => result.refetch()}>Retry</button>
          </>
        )}
      </Feedback>
      {denied ? (
        <Feedback>
          Access to saved items requires an approved membership and an active
          session.
        </Feedback>
      ) : result.isPending ? (
        <p role="status">Loading saved items…</p>
      ) : result.isLoadingError ? (
        <Feedback>
          Couldn’t load saved items.{" "}
          <button onClick={() => result.refetch()}>Retry</button>
        </Feedback>
      ) : !entries.length ? (
        <p className="shopEmpty">
          No saved items yet. Use the heart on a listing to find it here later.
        </p>
      ) : (
        <>
          {available.length > 0 && (
            <Tiles
              items={available}
              select={(item) => select(item.id)}
              bookmark={(item) => (
                <SaveButton
                  title={item.title}
                  saved
                  compact
                  change={() => remove(item.id)}
                />
              )}
            />
          )}
          {unavailable.length > 0 && (
            <ul className="savedUnavailable">
              {unavailable.map((entry) => (
                <li className="demoRow" key={entry.listing_id}>
                  <div>
                    <strong>Listing unavailable</strong>
                    <small>Saved {displayTime(entry.saved_at)}</small>
                  </div>
                  <button
                    className="outlineAction"
                    disabled={removing === entry.listing_id}
                    onClick={() => remove(entry.listing_id)}
                  >
                    Remove bookmark
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {!denied && !result.isPending && (page > 1 || result.data?.hasNext) && (
        <div className="formActions">
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span>Page {page}</span>
          <button
            disabled={!result.data?.hasNext}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
