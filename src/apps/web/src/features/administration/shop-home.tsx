"use client";
import { useState } from "react";
import { Tiles } from "../listings/browse";
import { Gallery } from "../listings/gallery";
import type { Workspace, Product } from "../listings/portal-types";
import { Icon } from "./shop-shell";
export function ShopHome({
  data,
  resident,
  go,
  contact,
}: {
  data: Workspace;
  resident: boolean;
  go: (v: string) => void;
  contact: (id: string, mode: "Chat" | "Appointment" | "Reservation") => void;
}) {
  const [selected, setSelected] = useState<Product | null>(null);
  if (selected)
    return (
      <>
        <button className="backLink" onClick={() => setSelected(null)}>
          ‹ Back to home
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
  const items = data.items.filter((i) => i.status === "PUBLISHED").slice(0, 4);
  return (
    <>
      <div className="shopHeading homeTitle">
        <div>
          <p className="shopEyebrow">
            {data.communities.find((c) => c.id === data.scope)?.name ??
              "Pass It On"}
          </p>
          <h1>{resident ? "Community home" : "Admin home"}</h1>
        </div>
      </div>
      <div className="homeLead">
        <section className="storeHero">
          <div>
            <h2>Good things deserve another home.</h2>
            <p>Discover pre-loved finds in your neighbourhood.</p>
            <button onClick={() => go("Marketplace")}>
              Browse marketplace
            </button>
          </div>
        </section>
        <aside className="activity">
          <h2>{resident ? "Community activity" : "Community desk"}</h2>
          {(resident
            ? [
                ["marketplace", "Latest listings", items.length, "Marketplace"],
                [
                  "services",
                  "Service offers",
                  data.offers?.length ?? 0,
                  "Offers & services",
                ],
                [
                  "notifications",
                  "Announcements",
                  data.announcements?.filter((a) => a.visible).length ?? 0,
                  "Announcements",
                ],
              ]
            : [
                [
                  "community",
                  "Resident applications",
                  data.members.filter((m) => m.status === "PENDING").length,
                  "Community",
                ],
                [
                  "checklist",
                  "Listings to review",
                  data.items.filter((i) => i.status === "PENDING_REVIEW")
                    .length,
                  "Community",
                ],
                [
                  "box",
                  "Available categories",
                  data.categories.filter((c) => c.status === "ACTIVE").length,
                  "Community",
                ],
              ]
          ).map(([icon, label, n, target]) => (
            <button key={label} onClick={() => go(String(target))}>
              <Icon name={String(icon)} />
              <span>{label}</span>
              <b>{n}</b>
            </button>
          ))}
        </aside>
      </div>
      <div className="shelfTitle">
        <h2>Latest listings</h2>
        <button onClick={() => go("Marketplace")}>View all</button>
      </div>
      {items.length ? (
        <Tiles items={items} select={setSelected} />
      ) : (
        <p className="shopEmpty">
          Approved listings will appear here when a resident shares an item.
        </p>
      )}
    </>
  );
}
