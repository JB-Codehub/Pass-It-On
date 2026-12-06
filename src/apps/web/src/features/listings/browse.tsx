"use client";
import Image from "next/image";
import { useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { Icon } from "../administration/shop-shell";
import { Feedback } from "../feedback/feedback";
import { Gallery } from "./gallery";
import type { Workspace, Product } from "./portal-types";
export function Tiles({
  items,
  select,
}: {
  items: Product[];
  select: (item: Product) => void;
}) {
  return (
    <div className="shopGrid">
      {items.map((i) => (
        <button className="shopTile" key={i.id} onClick={() => select(i)}>
          <span className="tileImage">
            <Image
              src={"/api/v1/media/" + i.media[0].id}
              alt=""
              width={450}
              height={330}
              unoptimized
            />
            <small>
              {i.reserved
                ? "Reserved"
                : i.price_type === "FREE"
                  ? "Giveaway"
                  : i.price_type === "NEGOTIABLE"
                    ? "Negotiable"
                    : "Fixed price"}
            </small>
          </span>
          <span className="tileBody">
            <strong>
              {i.price_type === "FREE"
                ? "Free"
                : "AED " + Number(i.price_amount).toLocaleString("en-AE")}
            </strong>
            <b>{i.title}</b>
            <small>
              {i.condition} · {i.category}
            </small>
          </span>
        </button>
      ))}
    </div>
  );
}
type BrowseProps = {
  data: Workspace;
  query: string;
  popular: string[];
  search: (q: string) => void;
  contact: (id: string, mode: "Chat" | "Appointment" | "Reservation") => void;
};
function Results({ data, query, popular, search, contact }: BrowseProps) {
  const [category, setCategory] = useState(""),
    [condition, setCondition] = useState(""),
    [price, setPrice] = useState(""),
    [more, setMore] = useState(false),
    [range, setRange] = useState({ min: "", max: "" }),
    [sort, setSort] = useState("new"),
    [page, setPage] = useState(1),
    [selected, select] = useState<Product | null>(null);
  const params = new URLSearchParams({
    community: data.scope ?? "",
    q: query,
    category,
    condition,
    price,
    ...range,
    sort,
    page: String(page),
  });
  const result = useQuery<{ items: Product[]; total: number }>({
    queryKey: ["catalog", params.toString()],
    enabled: !!data.scope,
    retry: false,
    queryFn: async ({ signal }) => {
      const r = await fetch("/api/v1/catalog?" + params, {
        signal,
        cache: "no-store",
      });
      if (!r.ok) throw Error("Cannot load this community.");
      return r.json();
    },
  });
  if (selected)
    return (
      <>
        <button className="backLink" onClick={() => select(null)}>
          ‹ Back to marketplace
        </button>
        <Gallery
          item={selected}
          contact={
            data.canPost && !data.mine?.some((p) => p.id === selected.id)
              ? (mode) => contact(selected.id, mode)
              : undefined
          }
        />
      </>
    );
  function control(
    label: string,
    value: string,
    update: (s: string) => void,
    options: [string, string][],
  ) {
    return (
      <label>
        {label}
        <select
          aria-label={label}
          value={value}
          onChange={(e) => {
            update(e.target.value);
            setPage(1);
          }}
        >
          {options.map(([key, title]) => (
            <option key={key} value={key}>
              {title}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <section>
      <p className="shopEyebrow">Discover</p>
      <div className="demoHeading">
        <h1>Marketplace</h1>
        <button
          className="outlineAction"
          aria-expanded={more}
          onClick={() => setMore(!more)}
        >
          <Icon name="filter" /> Filters
        </button>
      </div>
      {popular.length > 0 && (
        <div>
          <small>Top searches this session</small>
          <div className="categoryStrip scrollChips">
            {popular.map((q) => (
              <button key={q} onClick={() => search(q)}>
                <Icon name="search" />
                {q}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="categoryStrip scrollChips" aria-label="Categories">
        {[
          "",
          ...data.categories
            .filter((c) => c.status === "ACTIVE")
            .map((c) => c.name),
        ].map((c) => (
          <button
            key={c}
            aria-pressed={c === category}
            onClick={() => {
              setCategory(c);
              setPage(1);
            }}
          >
            <Icon name={c ? "box" : "marketplace"} />
            {c || "All categories"}
          </button>
        ))}
      </div>
      <div className="shopFilters">
        <div
          className="categoryStrip scrollChips conditionChips"
          aria-label="Condition"
        >
          {["", "Like new", "Good", "Fair"].map((value) => (
            <button
              key={value}
              aria-pressed={condition === value}
              onClick={() => {
                setCondition(value);
                setPage(1);
              }}
            >
              {value || "Any condition"}
            </button>
          ))}
        </div>
        {control("Sort by", sort, setSort, [
          ["new", "Newest first"],
          ["low", "Price: low to high"],
          ["high", "Price: high to low"],
        ])}
      </div>
      {more && (
        <div className="shopFilters extraFilters">
          {control("Price type", price, setPrice, [
            ["", "Any price type"],
            ["FREE", "Free"],
            ["FIXED", "Fixed"],
            ["NEGOTIABLE", "Negotiable"],
          ])}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const min = String(f.get("min")),
                max = String(f.get("max"));
              if (min && max && Number(min) > Number(max)) {
                const input = e.currentTarget.elements.namedItem(
                  "max",
                ) as HTMLInputElement;
                input.setCustomValidity(
                  "Maximum must be at least the minimum.",
                );
                input.reportValidity();
                input.setCustomValidity("");
                return;
              }
              setRange({ min, max });
              setPage(1);
            }}
          >
            <label>
              Min AED
              <input
                name="min"
                type="number"
                min="0"
                max="9999999999"
                step="0.01"
                defaultValue={range.min}
              />
            </label>
            <label>
              Max AED
              <input
                name="max"
                type="number"
                min="0"
                max="9999999999"
                step="0.01"
                defaultValue={range.max}
                onInput={(e) => e.currentTarget.setCustomValidity("")}
              />
            </label>
            <button>Apply range</button>
          </form>
        </div>
      )}
      <Feedback tone="warning">
        {result.isRefetchError && (
          <>
            Couldn’t refresh listings. Showing the last loaded results.{" "}
            <button onClick={() => result.refetch()}>Retry</button>
          </>
        )}
      </Feedback>
      {result.isLoadingError ? (
        <Feedback>
          Marketplace unavailable.{" "}
          <button onClick={() => result.refetch()}>Retry</button>
        </Feedback>
      ) : result.isPending ? (
        <p role="status">Loading listings…</p>
      ) : (
        <>
          <p className="resultCount">
            {result.data?.total ?? 0} listings
            {query ? " matching “" + query + "”" : ""}
          </p>
          {result.data?.items.length ? (
            <Tiles items={result.data.items} select={select} />
          ) : (
            <p className="shopEmpty">
              {data.scope
                ? "No matching items in this community."
                : "Select or create a community to browse listings."}
            </p>
          )}
          {(result.data?.total ?? 0) > 24 && (
            <div>
              <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </button>{" "}
              Page {page}{" "}
              <button
                disabled={page * 24 >= (result.data?.total ?? 0)}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
export function Browse(props: BrowseProps) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <Results key={props.query + "-" + props.data.scope} {...props} />
    </QueryClientProvider>
  );
}
