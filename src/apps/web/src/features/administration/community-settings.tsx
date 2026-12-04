"use client";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toCanvas } from "qrcode";
import { Icon } from "./shop-shell";
import type { Workspace, CommunitySettings } from "../listings/portal-types";

type Fields = {
  name: string;
  slug: string;
  city: string;
  address: string;
  location: string;
  about: string;
  rules: string;
  memberApproval: string;
  postApproval: string;
  category: string;
  limit: string;
};
export function CommunityForm({
  data,
  create,
  save,
}: {
  data: Workspace;
  create: boolean;
  save: (fields: Record<string, unknown>) => Promise<boolean>;
}) {
  const details = create ? undefined : data.details;
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { isSubmitting },
  } = useForm<Fields>({
    defaultValues: {
      name: "",
      slug: "",
      city: "Dubai",
      address: details?.address ?? "",
      location: details?.location ?? "",
      about: details?.about ?? "",
      rules: details?.rules ?? "",
      memberApproval: details?.member_approval ?? "MANUAL",
      postApproval: details?.post_approval ?? "MANUAL",
      category: details?.auto_category_id ?? "",
      limit: details?.auto_price_limit ?? "",
    },
  });
  const postApproval = useWatch({ control, name: "postApproval" });
  const [cover, setCover] = useState<File | null>(null),
    [error, setError] = useState("");
  return (
    <form
      className="communityEditor"
      onSubmit={handleSubmit(async (fields) => {
        setError("");
        let photo: string | undefined;
        if (cover) {
          if (cover.size > 3 * 1024 * 1024) {
            setError("Choose a cover image under 3 MB.");
            return;
          }
          try {
            photo = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () =>
                resolve(String(reader.result).split(",")[1]);
              reader.onerror = reject;
              reader.readAsDataURL(cover);
            });
          } catch {
            setError("The cover image could not be read.");
            return;
          }
        }
        const { name, slug, city, category, limit, ...settings } = fields;
        await save({
          ...settings,
          ...(create
            ? { name, slug, city }
            : { id: details?.id, version: details?.version }),
          ...(postApproval === "HYBRID" ? { category, limit } : {}),
          ...(photo ? { cover: photo } : {}),
        });
      })}
    >
      {create && (
        <>
          <label>
            Community name
            <input
              required
              maxLength={100}
              {...register("name", {
                onChange: (e) =>
                  setValue(
                    "slug",
                    e.target.value
                      .toLowerCase()
                      .trim()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/^-|-$/g, "")
                      .slice(0, 80)
                      .replace(/-$/, ""),
                  ),
              })}
            />
          </label>
          <label>
            Community slug
            <input
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              maxLength={80}
              {...register("slug")}
            />
          </label>
          <label>
            City
            <input required maxLength={100} {...register("city")} />
          </label>
        </>
      )}
      <label>
        Address
        <input maxLength={400} {...register("address")} />
      </label>
      <label>
        Location
        <input
          maxLength={200}
          placeholder="Neighbourhood or map link"
          {...register("location")}
        />
      </label>
      <label>
        About the community
        <textarea maxLength={2000} {...register("about")} />
      </label>
      <label>
        Community rules
        <textarea maxLength={5000} {...register("rules")} />
      </label>
      <label
        className="coverDrop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          setCover(e.dataTransfer.files[0] ?? null);
        }}
      >
        <Icon name="camera" />
        <span>{cover?.name ?? "Choose or drop a community cover photo"}</span>
        <input
          aria-label="Community cover photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => setCover(e.target.files?.[0] ?? null)}
        />
      </label>
      <label>
        Member approval
        <select {...register("memberApproval")}>
          <option value="MANUAL">Manual review</option>
          <option value="AUTO">Auto-approve invited residents</option>
          <option value="HYBRID">Auto-approve single-use invites only</option>
        </select>
      </label>
      <label>
        Post approval
        <select {...register("postApproval")}>
          <option value="MANUAL">Manual review</option>
          <option value="AUTO">Auto-publish approved categories</option>
          {!create && (
            <option value="HYBRID">Hybrid by category and price</option>
          )}
        </select>
      </label>
      {postApproval === "HYBRID" && (
        <>
          <label>
            Auto-publish category
            <select required {...register("category")}>
              <option value="">Choose a category</option>
              {data.categories
                .filter((c) => c.status === "ACTIVE")
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Auto-publish up to AED
            <input
              required
              type="number"
              min="0"
              max="9999999999"
              step="0.01"
              {...register("limit")}
            />
          </label>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button disabled={isSubmitting}>
        {create ? "Create community" : "Save community settings"}
      </button>
    </form>
  );
}

export function InvitePreview({ url, size }: { url: string; size: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (canvas.current)
      toCanvas(canvas.current, url, { width: size, margin: 2 }).catch(() =>
        setMessage("QR code could not be generated."),
      );
  }, [url, size]);
  return (
    <div className="invitePreview">
      <canvas
        ref={canvas}
        role="img"
        aria-label="Resident invitation QR code"
      />
      <div>
        <a href={url}>Open resident invitation</a>
        <p>
          <strong>Registration URL</strong>
          <br />
          {url}
        </p>
        <button
          className="outlineAction"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setMessage("Invitation link copied.");
            } catch {
              setMessage("Select the link above to copy it.");
            }
          }}
        >
          Copy invitation link
        </button>
        <button
          className="outlineAction"
          onClick={() => {
            if (!canvas.current) return;
            const link = document.createElement("a");
            link.href = canvas.current.toDataURL("image/png");
            link.download = "community-registration-qr.png";
            link.click();
          }}
        >
          Download QR
        </button>
        <p role="status">{message}</p>
      </div>
    </div>
  );
}

export function CommunitySummary({ details }: { details?: CommunitySettings }) {
  if (
    !details ||
    !(details.about || details.rules || details.location || details.address)
  )
    return null;
  return (
    <section className="communitySummary">
      <h2>About this community</h2>
      {details.about && <p>{details.about}</p>}
      {(details.address || details.location) && (
        <p>
          <Icon name="location" />
          {[details.address, details.location].filter(Boolean).join(" · ")}
        </p>
      )}
      {details.rules && (
        <details>
          <summary>Community rules</summary>
          <p>{details.rules}</p>
        </details>
      )}
    </section>
  );
}
