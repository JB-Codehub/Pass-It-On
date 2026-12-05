"use client";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import Image from "next/image";
import { UploadZone, type Upload } from "./portal-media";
import { priceRange } from "./pickup";
import { Icon } from "../administration/shop-shell";
import type { Workspace, Send, OwnedPost } from "./portal-types";
type Fields = {
  title: string;
  description: string;
  condition: string;
  categoryId: string;
  priceType: string;
  amount: string;
  availableFrom: string;
  availableUntil: string;
  collectBy: string;
};
export function Composer({
  data,
  send,
  done,
  existing,
}: {
  data: Workspace;
  send: Send;
  done: (message: string) => void;
  existing?: OwnedPost;
}) {
  const [files, setFiles] = useState<Upload[]>([]),
    [notice, setNotice] = useState(""),
    [category, setCategory] = useState(""),
    [searching, setSearching] = useState(false),
    [requesting, setRequesting] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { isSubmitting },
  } = useForm<Fields>({
    defaultValues: existing
      ? {
          title: existing.title,
          description: existing.description,
          categoryId: existing.category_id,
          condition: existing.condition,
          priceType: existing.price_type,
          amount: existing.price_amount,
          availableFrom: localTime(existing.available_from),
          availableUntil: localTime(existing.available_until),
          collectBy: localTime(existing.collect_by),
        }
      : { priceType: "FREE", condition: "Good", categoryId: "" },
  });
  const mode = useWatch({ control, name: "priceType" });
  const amount = useWatch({ control, name: "amount" });
  const negotiation =
    mode === "NEGOTIABLE" && Number(amount) > 0 ? priceRange(amount) : null;
  const selected = useWatch({ control, name: "categoryId" }),
    condition = useWatch({ control, name: "condition" });
  const [addedCategory, setAddedCategory] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const activeCategories = data.categories.filter((c) => c.status === "ACTIVE");
  const allCategories =
    addedCategory && !activeCategories.some((c) => c.id === addedCategory.id)
      ? [...activeCategories, addedCategory]
      : activeCategories;
  const matches = allCategories.filter((c) =>
    c.name.toLowerCase().includes(category.trim().toLowerCase()),
  );
  if (!data.canPost)
    return (
      <section>
        <h2>Resident membership required</h2>
        <p>
          Items are posted by approved residents. Use Community to invite a
          seller and review their submission.
        </p>
      </section>
    );
  return (
    <>
      <div className="demoHeading">
        <h1>{existing ? "Edit post" : "Add post"}</h1>{" "}
        <div className="formActions">
          {existing?.status !== "PUBLISHED" && (
            <button
              form="compose-listing"
              className="outlineAction"
              disabled={isSubmitting}
              value="draft"
            >
              Save draft
            </button>
          )}
          <button form="compose-listing" disabled={isSubmitting}>
            {existing?.status === "PUBLISHED"
              ? "Save changes for review"
              : "Submit post"}
          </button>
        </div>
      </div>
      <form
        className="postStudio"
        id="compose-listing"
        onSubmit={(e) =>
          handleSubmit(async (values) => {
            const draft =
              (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                "value",
              ) === "draft";
            if (!selected) {
              setNotice("Choose an approved category.");
              return;
            }
            if (
              files.length ? files[0].kind !== "image" : !existing?.media.length
            ) {
              setNotice("Choose a cover image first.");
              return;
            }
            const { availableFrom, availableUntil, collectBy, ...listing } =
              values;
            if (
              !!availableFrom !== !!availableUntil ||
              (availableFrom && availableFrom >= availableUntil) ||
              (availableUntil && collectBy && availableUntil > collectBy)
            ) {
              setNotice(
                "Enter a complete availability window that ends by the collection deadline.",
              );
              return;
            }
            const toInstant = (value: string) =>
              value ? new Date(value).toISOString() : undefined;
            const result = await send({
              ...(existing
                ? {
                    operation: "edit-listing",
                    id: existing.id,
                    version: existing.version,
                  }
                : { operation: "submit" }),
              draft,
              communityId: data.scope,
              ...listing,
              availableFrom: toInstant(availableFrom),
              availableUntil: toInstant(availableUntil),
              collectBy: toInstant(collectBy),
              amount: mode === "FREE" ? "0" : values.amount,
              media: files.length
                ? files.map((f) => ({
                    kind: f.kind,
                    data: f.url.split(",")[1],
                  }))
                : undefined,
            });
            if (result) {
              done(
                draft
                  ? "Draft saved."
                  : "Post submitted. Check its status below.",
              );
            }
          })(e)
        }
      >
        <section className="studioMedia">
          <h2>Photos & video</h2>
          {existing?.media.length && !files.length ? (
            <div className="existingListingMedia">
              <p>
                Your saved media will be kept unless you upload replacements.
              </p>
              <div className="mediaTray">
                {existing.media.map((f) =>
                  f.type === "video/mp4" ? (
                    <video key={f.id} controls src={"/api/v1/media/" + f.id} />
                  ) : (
                    <Image
                      key={f.id}
                      src={"/api/v1/media/" + f.id}
                      alt="Saved listing photo"
                      width={160}
                      height={110}
                      unoptimized
                    />
                  ),
                )}
              </div>
            </div>
          ) : null}
          <UploadZone files={files} onChange={setFiles} />
          <div className="mediaTray">
            {files.map((f, i) => (
              <div key={i}>
                {f.kind === "video" ? (
                  <video src={f.url} controls />
                ) : (
                  <Image
                    src={f.url}
                    alt={f.name}
                    width={160}
                    height={110}
                    unoptimized
                  />
                )}
                <small>{i === 0 ? "Cover" : f.name}</small>
                <button
                  type="button"
                  aria-label={"Remove " + f.name}
                  onClick={() => setFiles(files.filter((_, n) => n !== i))}
                >
                  Remove
                </button>
                {i > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const n = [...files];
                      [n[i - 1], n[i]] = [n[i], n[i - 1]];
                      setFiles(n);
                    }}
                  >
                    Move earlier
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
        <div className="studioFields">
          <h2>Item details</h2>
          <label>
            Item title
            <input required maxLength={120} {...register("title")} />
          </label>
          <label>
            Description
            <textarea required maxLength={2000} {...register("description")} />
          </label>
          <fieldset>
            <legend>Category</legend>
            <div className="inlineCategorySearch">
              <button
                className="outlineAction"
                type="button"
                aria-label="Search categories"
                aria-expanded={searching}
                onClick={() => setSearching(!searching)}
              >
                <Icon name="search" />
              </button>
              {searching && (
                <input
                  aria-label="Find category"
                  autoFocus
                  value={category}
                  maxLength={80}
                  onChange={(e) => setCategory(e.target.value)}
                />
              )}
              {(!searching ||
                !category.trim() ||
                !matches.some(
                  (c) => c.name.toLowerCase() === category.trim().toLowerCase(),
                )) && (
                <button
                  className="outlineAction"
                  type="button"
                  aria-label="Add category"
                  disabled={requesting}
                  onClick={async () => {
                    if (!searching || !category.trim()) {
                      setSearching(true);
                      return;
                    }
                    setRequesting(true);
                    try {
                      const result = await send({
                        operation: "suggest",
                        communityId: data.scope,
                        name: category.trim(),
                      });
                      if (result) {
                        setAddedCategory({
                          id: result.id,
                          name: category.trim(),
                        });
                        setValue("categoryId", result.id);
                        setNotice("Category added.");
                        setCategory("");
                        setSearching(false);
                      }
                    } finally {
                      setRequesting(false);
                    }
                  }}
                >
                  <Icon name="add" />
                </button>
              )}
            </div>
            <div className="categoryStrip scrollChips">
              {matches.map((c) => (
                <button
                  type="button"
                  key={c.id}
                  aria-pressed={selected === c.id}
                  onClick={() => setValue("categoryId", c.id)}
                >
                  <Icon name="box" />
                  {c.name}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Condition</legend>
            <div className="categoryStrip scrollChips">
              {["Good", "Like new", "Fair"].map((c) => (
                <button
                  type="button"
                  key={c}
                  aria-pressed={condition === c}
                  onClick={() => setValue("condition", c)}
                >
                  {c}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Pricing</legend>
            <div className="categoryStrip scrollChips">
              {[
                ["FREE", "Give away"],
                ["FIXED", "Fixed price"],
                ["NEGOTIABLE", "Open to offers"],
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={mode === value}
                  onClick={() => setValue("priceType", value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          {mode !== "FREE" && (
            <label>
              Price in AED
              <input
                required
                inputMode="decimal"
                pattern="[0-9]+(\.[0-9]{1,2})?"
                {...register("amount")}
              />
            </label>
          )}
          {negotiation && (
            <p className="statusPill" aria-live="polite">
              Offer range AED {negotiation.min}–{negotiation.max} (±10%)
            </p>
          )}
          <fieldset>
            <legend>Seller availability</legend>
            <p>Choose a window for inspection or pickup in your local time.</p>
            <div className="availabilityFields">
              <label>
                Available from
                <input type="datetime-local" {...register("availableFrom")} />
              </label>
              <label>
                Available until
                <input type="datetime-local" {...register("availableUntil")} />
              </label>
            </div>
            <label>
              Collect by (optional)
              <input type="datetime-local" {...register("collectBy")} />
            </label>
          </fieldset>
        </div>
      </form>
      <p role="status">{notice}</p>
    </>
  );
}

function localTime(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
