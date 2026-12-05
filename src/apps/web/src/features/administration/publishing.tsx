"use client";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { Workspace, Send } from "../listings/portal-types";
import { Icon } from "./shop-shell";

export type PublishingTab = "Providers" | "Services" | "Announcements";
type Fields = {
  name: string;
  contact: string;
  note: string;
  until: string;
  title: string;
  description: string;
  providerId: string;
  categoryId: string;
  priceType: "QUOTE" | "FIXED" | "STARTING_FROM";
  amount: string;
  body: string;
  startsAt: string;
  expiresAt: string;
  pinned: boolean;
  notify: boolean;
};
const headlines: Record<PublishingTab, string> = {
  Providers: "Add provider",
  Services: "Add service",
  Announcements: "Add announcement",
};
const instant = (value: string) =>
  value ? new Date(value).toISOString() : undefined;
const money = (priceType?: string, amount?: string | null) =>
  priceType === "FIXED"
    ? "AED " + amount
    : priceType === "STARTING_FROM"
      ? "From AED " + amount
      : "Request quote";
function date(value?: string | null) {
  return value
    ? new Date(value).toLocaleString("en-AE", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "";
}
export function Publishing({
  tab,
  data,
  send,
  changeScope,
  initialAdd = false,
}: {
  tab: PublishingTab;
  data: Workspace;
  send: Send;
  changeScope: (id: string, open: boolean) => void;
  initialAdd?: boolean;
}) {
  const [adding, setAdding] = useState(initialAdd),
    [notice, setNotice] = useState(""),
    [saving, setSaving] = useState(false);
  const { register, handleSubmit, control, reset } = useForm<Fields>({
    defaultValues: { priceType: "QUOTE" },
  });
  const priceType = useWatch({ control, name: "priceType" });
  const options = data.communities.filter((c) => c.canManage);
  const name = options.find((c) => c.id === data.scope)?.name;
  const scope = (
    <label className="publishingScope">
      Community
      <select
        aria-label="Publishing community"
        value={data.scope ?? ""}
        onChange={(e) => changeScope(e.target.value, adding)}
      >
        {!data.scope && <option value="">Select a community</option>}
        {options.map((c) => (
          <option value={c.id} key={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );
  async function save(values: Record<string, unknown>, message: string) {
    setSaving(true);
    try {
      if (await send({ ...values, communityId: data.scope })) {
        setNotice(message);
        return true;
      }
    } finally {
      setSaving(false);
    }
    return false;
  }
  return (
    <section className="publishing">
      <div className="demoHeading">
        <div>
          <p className="shopEyebrow">Community administration</p>
          <h1>{tab}</h1>
        </div>
        {data.scope && (
          <button
            className={adding ? "outlineAction" : "iconAction"}
            onClick={() => {
              setAdding(!adding);
              setNotice("");
            }}
            aria-expanded={adding}
          >
            {adding ? (
              "Back to list"
            ) : (
              <>
                <Icon name="add" />
                {headlines[tab]}
              </>
            )}
          </button>
        )}
      </div>
      {!adding && scope}
      {adding && (
        <form
          className="publishForm"
          onSubmit={(e) => {
            const draft =
              (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                "value",
              ) === "draft";
            return handleSubmit(async (fields) => {
              const values =
                tab === "Providers"
                  ? {
                      operation: "provider",
                      name: fields.name,
                      note: fields.note,
                      until: fields.until,
                      contact: fields.contact,
                    }
                  : tab === "Services"
                    ? {
                        operation: "offer",
                        title: fields.title,
                        description: fields.description,
                        providerId: fields.providerId,
                        categoryId: fields.categoryId,
                        priceType: fields.priceType,
                        amount:
                          fields.priceType === "QUOTE"
                            ? undefined
                            : fields.amount,
                        draft,
                      }
                    : {
                        operation: "announce",
                        title: fields.title,
                        body: fields.body,
                        startsAt: instant(fields.startsAt),
                        expiresAt: instant(fields.expiresAt),
                        pinned: fields.pinned,
                        notify: fields.notify,
                        draft,
                      };
              if (
                await save(
                  values,
                  draft
                    ? "Draft saved for " + name + "."
                    : "Saved for " + name + ".",
                )
              ) {
                reset();
                setAdding(false);
              }
            })(e);
          }}
        >
          <h2>{headlines[tab]}</h2>
          {scope}
          {tab === "Providers" && (
            <>
              <label>
                Provider name
                <input required maxLength={120} {...register("name")} />
              </label>
              <label>
                Private contact
                <input
                  maxLength={240}
                  placeholder="Business phone or email"
                  {...register("contact")}
                />
              </label>
              <label>
                Clearance reference
                <input required maxLength={400} {...register("note")} />
              </label>
              <label>
                Clearance valid until
                <input type="date" required {...register("until")} />
              </label>
            </>
          )}
          {tab === "Services" && (
            <>
              <label>
                Service title
                <input required maxLength={120} {...register("title")} />
              </label>
              <label>
                Service description
                <textarea
                  required
                  maxLength={2000}
                  {...register("description")}
                />
              </label>
              <label>
                Provider
                <select
                  aria-label="Provider"
                  required
                  {...register("providerId")}
                >
                  <option value="">Select cleared provider</option>
                  {data.providers
                    ?.filter((p) => p.cleared)
                    .map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Service category
                <select
                  aria-label="Service category"
                  required
                  {...register("categoryId")}
                >
                  <option value="">Select active category</option>
                  {data.categories
                    .filter((c) => c.status === "ACTIVE")
                    .map((c) => (
                      <option value={c.id} key={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Pricing
                <select {...register("priceType")}>
                  <option value="QUOTE">Request quote</option>
                  <option value="FIXED">Fixed price</option>
                  <option value="STARTING_FROM">Starting from</option>
                </select>
              </label>
              {priceType !== "QUOTE" && (
                <label>
                  Amount in AED
                  <input
                    type="number"
                    min="0.01"
                    max="9999999999.99"
                    step="0.01"
                    required
                    {...register("amount")}
                  />
                </label>
              )}
            </>
          )}
          {tab === "Announcements" && (
            <>
              <label>
                Announcement title
                <input required maxLength={120} {...register("title")} />
              </label>
              <label>
                Announcement text
                <textarea required maxLength={3000} {...register("body")} />
              </label>
              <div className="availabilityFields">
                <label>
                  Start time
                  <input type="datetime-local" {...register("startsAt")} />
                </label>
                <label>
                  End time
                  <input type="datetime-local" {...register("expiresAt")} />
                </label>
              </div>
              <label className="dealCheck">
                <input type="checkbox" {...register("pinned")} />
                Pin announcement
              </label>
              <label className="dealCheck">
                <input type="checkbox" {...register("notify")} />
                Notify approved residents in this community
              </label>
            </>
          )}
          <div className="formActions">
            {tab !== "Providers" && (
              <button className="outlineAction" disabled={saving} value="draft">
                Save draft
              </button>
            )}
            <button disabled={saving}>
              {tab === "Providers"
                ? "Add cleared provider"
                : tab === "Services"
                  ? "Publish service"
                  : "Publish announcement"}
            </button>
          </div>
        </form>
      )}
      <p role="status">{notice}</p>
      {!data.scope ? (
        <p className="shopEmpty">Select a managed community.</p>
      ) : (
        !adding && (
          <>
            {tab === "Providers" &&
              (data.providers?.length ? (
                data.providers.map((p) => (
                  <div className="demoRow" key={p.id}>
                    <Icon name="services" />
                    <div>
                      <strong>{p.name}</strong>
                      <small>Clearance until {p.valid_until}</small>
                      {p.contact && <small>{p.contact}</small>}
                      {p.clearance_note && <small>{p.clearance_note}</small>}
                    </div>
                    <span className="statusPill">
                      {p.cleared ? "Cleared" : "Expired"}
                    </span>
                  </div>
                ))
              ) : (
                <p className="shopEmpty">No providers in this community.</p>
              ))}
            {tab === "Services" &&
              (data.offers?.length ? (
                data.offers.map((o) => (
                  <div className="demoRow" key={o.id}>
                    <Icon name="services" />
                    <div>
                      <strong>{o.title}</strong>
                      <small>
                        {o.provider} · {money(o.price_type, o.price_amount)}
                      </small>
                      <small>{o.description}</small>
                    </div>
                    <span className="statusPill">
                      {o.status === "ACTIVE" && !o.visible
                        ? "Hidden"
                        : o.status}
                    </span>
                    {o.status !== "ARCHIVED" && (
                      <>
                        <button
                          disabled={saving}
                          onClick={() =>
                            save(
                              {
                                operation: "service-status",
                                id: o.id,
                                version: o.version,
                                status:
                                  o.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
                              },
                              "Service updated.",
                            )
                          }
                        >
                          {o.status === "ACTIVE" ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          className="outlineAction"
                          disabled={saving}
                          onClick={() => {
                            if (window.confirm("Archive this service?"))
                              void save(
                                {
                                  operation: "service-status",
                                  id: o.id,
                                  version: o.version,
                                  status: "ARCHIVED",
                                },
                                "Service archived.",
                              );
                          }}
                        >
                          Archive
                        </button>
                      </>
                    )}
                  </div>
                ))
              ) : (
                <p className="shopEmpty">No services in this community.</p>
              ))}
            {tab === "Announcements" &&
              (data.announcements?.length ? (
                data.announcements.map((a) => (
                  <div className="demoRow" key={a.id}>
                    <Icon name="notifications" />
                    <div>
                      <strong>{a.title}</strong>
                      <small>{a.body}</small>
                      <small>
                        {date(a.starts_at)}
                        {a.expires_at && " – " + date(a.expires_at)}
                      </small>
                      <small>
                        {[
                          a.pinned ? "Pinned" : "",
                          a.notify ? "In-app notification" : "",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </div>
                    <span className="statusPill">
                      {a.status === "PUBLISHED" && !a.visible
                        ? a.starts_at && new Date(a.starts_at) > new Date()
                          ? "Scheduled"
                          : "Expired"
                        : a.status}
                    </span>
                    {a.status === "DRAFT" && (
                      <button
                        disabled={saving}
                        onClick={() =>
                          save(
                            {
                              operation: "announcement-status",
                              id: a.id,
                              version: a.version,
                              status: "PUBLISHED",
                            },
                            "Announcement published.",
                          )
                        }
                      >
                        Publish draft
                      </button>
                    )}
                    {a.status !== "ARCHIVED" && (
                      <button
                        className="outlineAction"
                        disabled={saving}
                        onClick={() => {
                          if (window.confirm("Archive this announcement?"))
                            void save(
                              {
                                operation: "announcement-status",
                                id: a.id,
                                version: a.version,
                                status: "ARCHIVED",
                              },
                              "Announcement archived.",
                            );
                        }}
                      >
                        Archive
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <p className="shopEmpty">No announcements in this community.</p>
              ))}
          </>
        )
      )}
    </section>
  );
}
export function ResidentPublishing({
  data,
  services,
}: {
  data: Workspace;
  services: boolean;
}) {
  const offers = data.offers?.filter((o) => o.visible) ?? [],
    announcements = data.announcements?.filter((a) => a.visible) ?? [];
  return (
    <section>
      <h1>{services ? "Offers & services" : "Announcements"}</h1>
      {services ? (
        offers.length ? (
          offers.map((o) => (
            <article className="serviceEntry" key={o.id}>
              <h2>{o.title}</h2>
              <p>
                {o.provider} · {money(o.price_type, o.price_amount)}
              </p>
              <p>{o.description}</p>
            </article>
          ))
        ) : (
          <p className="shopEmpty">No active services in this community.</p>
        )
      ) : announcements.length ? (
        announcements.map((a) => (
          <article
            id={"announcement-" + a.id}
            className="serviceEntry"
            key={a.id}
          >
            {a.pinned && <small>Pinned</small>}
            <h2>{a.title}</h2>
            <p>{a.body}</p>
          </article>
        ))
      ) : (
        <p className="shopEmpty">No announcements published yet.</p>
      )}
    </section>
  );
}
