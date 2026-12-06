"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { displayTime } from "../listings/pickup";
import { Feedback } from "../feedback/feedback";

export type DisputeCase = {
  id: string;
  version: number;
  title: string;
  community_id: string;
  community: string;
  opened_at: string;
  status: "OPEN" | "ESCALATED" | "RELEASED";
  reason: "ITEM" | "CASH" | "OTHER";
  amount: string;
  buyer_confirmed: boolean;
  seller_confirmed: boolean;
  description: string | null;
  resolution: string | null;
  escalation_reason: string | null;
  evidence:
    { id: string; body: string; author: string; created_at: string }[] | null;
};
const decisionFields = z.object({
  decision: z.enum(["RELEASE", "ESCALATE"]),
  reason: z.string().trim().min(1).max(1000),
  confirmed: z.literal(true),
});
type ReviewFields = { decision: string; reason: string; confirmed: boolean };

export function DealReview({
  item,
  csrf,
  canRelease,
  canEscalate,
}: {
  item: DisputeCase;
  csrf: string;
  canRelease: boolean;
  canEscalate: boolean;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [savedVersion, setSavedVersion] = useState<number>();
  const receipt = useRef<{ body: string; id: string } | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<ReviewFields>();
  const status = {
    OPEN: "Under review",
    ESCALATED: "Escalated",
    RELEASED: "Released",
  };

  async function submit(values: ReviewFields) {
    const parsed = decisionFields.safeParse(values);
    if (!parsed.success) {
      setMessage("Choose an action, enter a reason and confirm your decision.");
      return;
    }
    const body = JSON.stringify({
      operation: "review-handover-dispute",
      communityId: item.community_id,
      id: item.id,
      version: item.version,
      reason: parsed.data.reason,
      decision: parsed.data.decision,
    });
    if (receipt.current?.body !== body)
      receipt.current = { body, id: crypto.randomUUID() };
    try {
      const response = await fetch("/api/v1/workspace", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": receipt.current.id,
          "X-CSRF-Token": csrf,
        },
        body,
      });
      if (!response.ok) {
        setMessage(
          response.status === 409
            ? "This case changed. Refresh the page before trying again."
            : "The decision could not be saved. Check your access and try again.",
        );
        return;
      }
      setMessage("");
      setSavedVersion(item.version);
      reset();
      router.refresh();
    } catch {
      setMessage("Could not reach the server. Retry to save your decision.");
    }
  }
  return (
    <>
      <p>
        {item.community} · <strong>{status[item.status]}</strong>
      </p>
      <section className="handoverPanel dealCase">
        <h2>Handover details</h2>
        <p>
          {Number(item.amount) ? "AED " + item.amount : "Free"} · Buyer{" "}
          {item.buyer_confirmed ? "confirmed" : "has yet to confirm"} · Seller{" "}
          {item.seller_confirmed ? "confirmed" : "has yet to confirm"}
        </p>
        <h3>
          {
            {
              ITEM: "Item handover",
              CASH: "Cash amount",
              OTHER: "Other issue",
            }[item.reason]
          }
        </h3>
        <p>{item.description}</p>
        {item.escalation_reason && (
          <>
            <h3>Escalation reason</h3>
            <p>{item.escalation_reason}</p>
          </>
        )}
        {item.resolution && (
          <>
            <h3>Resolution</h3>
            <p>{item.resolution}</p>
          </>
        )}
      </section>
      <details className="handoverPanel dealCase">
        <summary>Messages available when the case was opened</summary>
        {item.evidence?.length ? (
          <ul>
            {item.evidence.map((entry) => (
              <li key={entry.id}>
                <strong>
                  {entry.author} · {displayTime(entry.created_at)}
                </strong>
                <p>{entry.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p>No messages were available when the case opened.</p>
        )}
      </details>
      {item.status !== "RELEASED" &&
        (canRelease || canEscalate) &&
        savedVersion !== item.version && (
          <form
            className="dealForm handoverPanel dealCase"
            onSubmit={(event) => void handleSubmit(submit)(event)}
          >
            <h2>Record decision</h2>
            <p>
              Releasing cancels the reservation and leaves the exchange
              unconfirmed. Escalating keeps the listing reserved for a platform
              administrator to review.
            </p>
            <label>
              <span id="dispute-decision-label">Action</span>
              <select
                aria-labelledby="dispute-decision-label"
                {...register("decision")}
                defaultValue=""
                required
              >
                <option value="" disabled>
                  Choose action
                </option>
                {canRelease && (
                  <option value="RELEASE">Release reservation</option>
                )}
                {canEscalate && (
                  <option value="ESCALATE">Escalate to platform</option>
                )}
              </select>
            </label>
            <label>
              Decision reason
              <textarea {...register("reason")} required maxLength={1000} />
            </label>
            <label className="dealCheck">
              <input type="checkbox" {...register("confirmed")} required />I
              confirm this decision.
            </label>
            <Feedback reserve>{message}</Feedback>
            <button disabled={isSubmitting}>Save decision</button>
          </form>
        )}
      <Feedback tone="success">
        {savedVersion !== undefined ? "Decision saved." : undefined}
      </Feedback>
    </>
  );
}
