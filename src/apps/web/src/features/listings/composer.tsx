"use client";
import { useRef, useState } from "react";
import { AvailabilityRange, localInstant } from "./availability";
import { Feedback } from "../feedback/feedback";
import {
  useWorkingDraft,
  type ListingFields,
  type WorkingDraft,
} from "./working-draft";
import { useForm, useWatch } from "react-hook-form";
import Image from "next/image";
import { UploadZone, type Upload } from "./portal-media";
import { priceRange } from "./pickup";
import { Icon } from "../administration/shop-shell";
import { FormDialog } from "../administration/form-dialog";
import type { Workspace, Send, OwnedPost } from "./portal-types";
export function Composer({
  data,
  send,
  done,
  existing,
  recovered,
  back,
  modal = false,
}: {
  data: Workspace;
  send: Send;
  done: (message: string) => void;
  existing?: OwnedPost;
  recovered?: WorkingDraft;
  back: () => void;
  modal?: boolean;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [files, setFiles] = useState<Upload[]>(() => recovered?.media ?? []),
    [error, setError] = useState(""),
    [category, setCategory] = useState(""),
    [requesting, setRequesting] = useState(false),
    [saving, setSaving] = useState(false);
  const [initial] = useState<ListingFields>(() => ({
    title: existing?.title ?? "",
    description: existing?.description ?? "",
    categoryId: existing?.category_id ?? "",
    condition: existing?.condition ?? "Good",
    priceType: existing?.price_type ?? "FREE",
    amount: existing?.price_amount ?? "",
    availableFrom: localTime(existing?.available_from),
    availableUntil: localTime(existing?.available_until),
    collectBy: localTime(existing?.collect_by),
    globalMarketplace: existing?.global_marketplace ?? false,
    ...recovered?.fields,
  }));
  const {
    register,
    handleSubmit,
    control,
    getValues,
    setValue,
    formState: { isSubmitting },
  } = useForm<ListingFields>({ defaultValues: initial });
  const fields = { ...initial, ...useWatch({ control }) };
  const { status, flush } = useWorkingDraft(
    existing,
    recovered,
    initial,
    fields,
    files,
    data.scope,
    send,
  );
  const { priceType: mode, amount, categoryId: selected, condition } = fields;
  const negotiation =
    mode === "NEGOTIABLE" && Number(amount) > 0 ? priceRange(amount) : null;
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
  const busy = saving || isSubmitting;
  const hasCover = files.length
    ? files[0].kind === "image"
    : !!existing?.media.length;
  function rangeError({
    availableFrom,
    availableUntil,
    collectBy,
  }: ListingFields) {
    if (
      !!availableFrom !== !!availableUntil ||
      (availableFrom && availableFrom >= availableUntil) ||
      (availableUntil && collectBy && availableUntil > collectBy)
    )
      return "Choose a complete availability range that ends by the collection deadline.";
    if (
      (availableFrom &&
        availableFrom !== localTime(existing?.available_from) &&
        availableFrom < localInstant(new Date())) ||
      (collectBy &&
        collectBy !== localTime(existing?.collect_by) &&
        collectBy < localInstant(new Date()))
    )
      return "Choose availability and collection times in the future.";
    return "";
  }
  async function finish(values: ListingFields, draft: boolean) {
    const { availableFrom, availableUntil, collectBy, ...listing } = values;
    const problem = !values.categoryId
      ? "Choose an approved category."
      : !hasCover
        ? "Choose a cover image."
        : rangeError(values);
    if (problem) {
      setError(problem);
      return;
    }
    const workingDraft = await flush(values);
    if (workingDraft === null) return;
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
      workingDraft,
      communityId: data.scope,
      ...listing,
      availableFrom: toInstant(availableFrom),
      availableUntil: toInstant(availableUntil),
      collectBy: toInstant(collectBy),
      amount: values.priceType === "FREE" ? "0" : values.amount,
      media: files.length
        ? files.map((f) => ({ kind: f.kind, data: f.url.split(",")[1] }))
        : undefined,
    });
    if (result) done(draft ? "Draft saved." : "Post submitted.");
    else
      setError("The post could not be saved. Your draft is still available.");
  }
  async function leave(manualSave: boolean) {
    setSaving(true);
    try {
      const values = getValues();
      if (
        manualSave &&
        form.current?.checkValidity() &&
        values.categoryId &&
        hasCover &&
        !rangeError(values)
      ) {
        await finish(values, true);
        return;
      }
      const draft = await flush(values);
      if (draft === null) return;
      if (manualSave && draft) done("Draft saved.");
      else back();
    } finally {
      setSaving(false);
    }
  }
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
  const title = existing
    ? "Edit post"
    : recovered
      ? "Continue draft"
      : "Add post";
  const content = (
    <>
      {!modal && (
        <button
          type="button"
          className="backLink composerBack"
          disabled={busy}
          onClick={() => void leave(false)}
        >
          <span aria-hidden="true">←</span> Back to my posts
        </button>
      )}
      <div className="demoHeading">
        {!modal && <h1>{title}</h1>}
        <p className="draftIndicator" role="status">
          {status === "saving"
            ? "Saving draft…"
            : status === "saved"
              ? "Draft saved automatically"
              : status === "failed"
                ? "Draft save failed. Use Save draft to retry."
                : "Changes save as a draft."}
        </p>
      </div>
      <form
        ref={form}
        className="postStudio"
        id="compose-listing"
        onSubmit={handleSubmit((values) => finish(values, false))}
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
            <div className="inlineCategorySearch composerCategorySearch">
              <Icon name="search" />
              <input
                aria-label="Find category"
                placeholder="Search categories"
                value={category}
                maxLength={80}
                onChange={(e) => setCategory(e.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.preventDefault();
                }}
              />
              {!!category.trim() && matches.length === 0 && (
                <button
                  className="outlineAction"
                  type="button"
                  aria-label="Add category"
                  title={"Add " + category.trim()}
                  disabled={requesting || busy}
                  onClick={async () => {
                    setRequesting(true);
                    try {
                      const name = category.trim();
                      const result = await send({
                        operation: "suggest",
                        communityId: data.scope,
                        name,
                      });
                      if (result) {
                        setAddedCategory({ id: result.id, name });
                        setValue("categoryId", result.id);
                        setCategory("");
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
            <legend>Listing visibility</legend>
            <label className="studioVisibility">
              <input
                type="checkbox"
                aria-describedby="global-marketplace-note"
                {...register("globalMarketplace")}
              />
              Show in Global marketplace
            </label>
            <p id="global-marketplace-note">
              Approved residents in other communities can view this listing and
              its photos after publication.
            </p>
          </fieldset>
          <fieldset>
            <legend>Seller availability</legend>
            <p>Choose a window for inspection or pickup in your local time.</p>
            <AvailabilityRange
              from={fields.availableFrom}
              until={fields.availableUntil}
              change={(from, until) => {
                setValue("availableFrom", from);
                setValue("availableUntil", until);
              }}
            />
            <label>
              Collect by (optional)
              <input
                type="datetime-local"
                min={fields.availableUntil || undefined}
                {...register("collectBy")}
                onFocus={(event) => {
                  if (
                    event.currentTarget.value !==
                      localTime(existing?.collect_by) ||
                    !existing?.collect_by
                  )
                    event.currentTarget.min =
                      [fields.availableUntil, localInstant(new Date())]
                        .sort()
                        .at(-1) ?? "";
                }}
              />
            </label>
          </fieldset>
        </div>
        <div className="studioSubmit">
          <Feedback>{error}</Feedback>
          <div className="formActions">
            {existing?.status !== "PUBLISHED" && (
              <button
                type="button"
                className="outlineAction"
                disabled={busy}
                onClick={() => void leave(true)}
              >
                Save draft
              </button>
            )}
            <button type="submit" disabled={busy}>
              {isSubmitting
                ? "Submitting…"
                : existing?.status === "PUBLISHED"
                  ? modal
                    ? "Save changes"
                    : "Save changes for review"
                  : "Submit post"}
            </button>
          </div>
        </div>
      </form>
    </>
  );
  return modal ? (
    <FormDialog
      title={title}
      wide
      onClose={() => {
        if (!busy) void leave(false);
      }}
    >
      {content}
    </FormDialog>
  ) : (
    content
  );
}

function localTime(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
