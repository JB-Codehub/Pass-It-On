"use client";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { draftSchema } from "../../../features/listings/draft.mjs";
type Fields = {
  title: string;
  description: string;
  category: string;
  condition: string;
  priceType: "FREE" | "FIXED" | "NEGOTIABLE";
  priceAmount: string;
  collectBy: string;
};
export default function Sell() {
  const { register, handleSubmit, control, setValue } = useForm<Fields>({
    defaultValues: { priceType: "FREE", priceAmount: "", collectBy: "" },
  });
  const mode = useWatch({ control, name: "priceType" });
  const [message, setMessage] = useState(""),
    [preview, showPreview] = useState<Fields | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const check = handleSubmit((values) => {
    const result = draftSchema.safeParse(values);
    if (!result.success) {
      setMessage(
        result.error.issues
          .map((issue: { message: string }) => issue.message)
          .join(". "),
      );
      return;
    }
    if (!photos.length || photos.length > 8) {
      setMessage("Choose one to eight photos.");
      return;
    }
    setMessage("");
    showPreview(values);
  });
  return (
    <section className="composer">
      <p className="overline">Listing studio · Local preview</p>
      <h1>Pass something on.</h1>
      <p>Preview a draft on this device. Photos stay in your browser.</p>
      <form hidden={!!preview} onSubmit={check}>
        <label className="upload">
          Item photos
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => setPhotos(Array.from(e.target.files ?? []))}
          />
        </label>
        <label>
          Title
          <input
            {...register("title")}
            placeholder="What are you passing on?"
            required
          />
        </label>
        <label>
          Suggest a category
          <input {...register("category")} required />
        </label>
        <label>
          Condition
          <select {...register("condition")} required defaultValue="">
            <option value="">Select condition</option>
            <option>Like new</option>
            <option>Good</option>
            <option>Fair</option>
          </select>
        </label>
        <label>
          Description
          <textarea {...register("description")} required rows={3} />
        </label>
        <label>
          Pricing
          <select
            {...register("priceType", {
              onChange: (e) => {
                if (e.target.value === "FREE") setValue("priceAmount", "");
              },
            })}
          >
            <option value="FREE">Free</option>
            <option value="FIXED">Fixed price</option>
            <option value="NEGOTIABLE">Negotiable</option>
          </select>
        </label>
        {mode !== "FREE" && (
          <label>
            Price in AED
            <input inputMode="decimal" {...register("priceAmount")} required />
          </label>
        )}
        <label>
          Collect by (optional)
          <input type="datetime-local" {...register("collectBy")} />
        </label>
        {message && <p role="alert">{message}</p>}
        <button>Preview listing</button>
      </form>
      {preview && (
        <article aria-live="polite">
          <h2>{preview.title}</h2>
          <p>{preview.description}</p>
          <p>
            {preview.priceType === "FREE"
              ? "Free"
              : "AED " + preview.priceAmount}{" "}
            · {preview.condition}
          </p>
          <p>Suggested category · {preview.category}</p>
          <p>{photos.length} photo(s) selected</p>
          {preview.collectBy && <p>Collect by {preview.collectBy}</p>}
          <button onClick={() => showPreview(null)}>Edit draft</button>
        </article>
      )}
    </section>
  );
}
