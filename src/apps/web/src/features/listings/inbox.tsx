"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { Icon } from "../administration/shop-shell";
import { Feedback } from "../feedback/feedback";
import type { Send, Workspace } from "./portal-types";
import { displayTime, priceRange } from "./pickup";

type Thread = {
  id: string;
  title: string;
  contact: string;
  buyer: boolean;
  status: string;
  price_type: string;
  price_amount: string;
  available_from: string | null;
  available_until: string | null;
  collect_by: string | null;
};
type Message = {
  id: string;
  conversation_id: string;
  body: string;
  mine: boolean;
  created_at: string;
};
type Appointment = {
  id: string;
  conversation_id: string;
  kind: string;
  starts_at: string;
  ends_at: string;
  status: string;
  mine: boolean;
  upcoming: boolean;
  can_report_missed?: boolean;
};
type AppointmentChange = {
  id: string;
  appointment_id: string;
  conversation_id: string;
  starts_at: string;
  ends_at: string;
  reason: string | null;
  mine: boolean;
};
type Reservation = {
  id: string;
  conversation_id: string;
  amount: string;
  expires_at: string;
  status: string;
  completed_at?: string | null;
  confirmed_by_me?: string | null;
  confirmed_by_peer?: string | null;
  dispute_status?: string | null;
  resolved_at?: string | null;
};
function reservationStatus(reservation: Reservation) {
  if (reservation.dispute_status === "RELEASED") return "Released after review";
  if (reservation.dispute_status === "ESCALATED") return "Escalated for review";
  if (reservation.status === "DISPUTED") return "Disputed";
  if (reservation.status === "NO_SHOW") return "Missed pickup";
  if (reservation.status === "COMPLETED") return "Completed";
  if (reservation.status === "ACTIVE")
    return reservation.confirmed_by_me || reservation.confirmed_by_peer
      ? "Awaiting confirmation"
      : "Reserved";
  return reservation.status;
}
type InboxData = {
  threads: Thread[];
  messages: Message[];
  appointments: Appointment[];
  appointmentChanges?: AppointmentChange[];
  reservations: Reservation[];
};
type Mode = "Chat" | "Appointment" | "Reservation" | "Transactions";
type Props = {
  data: Workspace;
  send: Send;
  threadId: string;
  mode: Mode;
  onActive?: (id: string) => void;
};
export function Inbox(props: Props) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <ConversationView key={props.threadId + props.mode} {...props} />
    </QueryClientProvider>
  );
}
function ConversationView({
  data,
  send,
  threadId,
  mode: initialMode,
  onActive,
}: Props) {
  const [active, select] = useState(threadId),
    [mode, setMode] = useState<Mode>(initialMode),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    onActive?.(active);
    return () => onActive?.("");
  }, [active, onActive]);
  const result = useQuery<InboxData>({
    queryKey: ["conversations", data.scope],
    refetchInterval: 5000,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await fetch(
        "/api/v1/conversations" +
          (data.scope ? "?community=" + data.scope : ""),
        {
          signal,
          cache: "no-store",
        },
      );
      if (!response.ok) throw Error("Chat unavailable.");
      return response.json();
    },
  });
  const thread =
    result.data?.threads.find((t) => t.id === active) ??
    result.data?.threads[0];
  async function action(values: Record<string, unknown>) {
    if (busy || !thread) return false;
    setBusy(true);
    try {
      if (
        !(await send({
          communityId: data.scope,
          conversationId: thread.id,
          ...values,
        }))
      )
        return false;
      await result.refetch();
      return true;
    } finally {
      setBusy(false);
    }
  }
  function form(submit: (fields: FormData) => Record<string, unknown>) {
    return async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = e.currentTarget;
      if (await action(submit(new FormData(form)))) form.reset();
    };
  }
  if (initialMode === "Transactions" && mode === "Transactions") {
    const reservations =
      result.data?.reservations.filter(
        (r) =>
          ["ACTIVE", "COMPLETED", "DISPUTED", "NO_SHOW"].includes(r.status) ||
          r.dispute_status === "RELEASED",
      ) ?? [];
    return (
      <section>
        <h1>Transactions</h1>
        <Feedback tone="warning">
          {result.isRefetchError && (
            <>
              Couldn’t refresh transactions. Showing the last loaded results.{" "}
              <button onClick={() => result.refetch()}>Retry</button>
            </>
          )}
        </Feedback>
        {result.isPending ? (
          <p role="status">Loading transactions…</p>
        ) : result.isLoadingError ? (
          <Feedback>
            Transactions unavailable.{" "}
            <button onClick={() => result.refetch()}>Retry</button>
          </Feedback>
        ) : !reservations.length ? (
          <p className="shopEmpty">
            Confirmed reservations and completed handovers appear here.
          </p>
        ) : (
          reservations.map((r) => {
            const item = result.data?.threads.find(
              (t) => t.id === r.conversation_id,
            );
            return (
              <div className="demoRow" key={r.id}>
                <Icon name="transaction" />
                <div>
                  <strong>{item?.title}</strong>
                  <small>
                    {Number(r.amount) > 0 ? "AED " + r.amount : "Free"}
                    {r.completed_at
                      ? " · Completed " + displayTime(r.completed_at)
                      : ""}
                  </small>
                </div>
                <span className="statusPill">{reservationStatus(r)}</span>
                <button
                  className="outlineAction"
                  onClick={() => {
                    select(r.conversation_id);
                    setMode("Reservation");
                  }}
                >
                  View handover
                </button>
              </div>
            );
          })
        )}
      </section>
    );
  }
  const appointments =
    result.data?.appointments.filter((x) => x.conversation_id === thread?.id) ??
    [];
  const reserves =
    result.data?.reservations.filter((x) => x.conversation_id === thread?.id) ??
    [];
  const canPickup = reserves.some((x) => x.status === "ACTIVE");
  const awaiting = reserves.some((x) => x.status === "REQUESTED");
  const range =
    thread?.price_type === "NEGOTIABLE"
      ? priceRange(thread.price_amount)
      : null;
  return (
    <section>
      {initialMode === "Transactions" && (
        <button className="backLink" onClick={() => setMode("Transactions")}>
          ‹ Back to transactions
        </button>
      )}
      <h1>{initialMode === "Transactions" ? "Handover" : "Chat"}</h1>
      <Feedback tone="warning">
        {result.isRefetchError && (
          <>
            Couldn’t refresh conversations. Showing the last loaded messages.{" "}
            <button onClick={() => result.refetch()}>Retry</button>
          </>
        )}
      </Feedback>
      {result.isLoadingError && (
        <Feedback>
          Unable to load your conversations.{" "}
          <button onClick={() => result.refetch()}>Retry</button>
        </Feedback>
      )}
      {result.isPending && <p role="status">Loading conversations…</p>}
      {!result.isPending && !result.isError && !thread && (
        <p className="shopEmpty">
          Open an item in the marketplace and choose Chat with seller to start.
        </p>
      )}
      {thread && (
        <div className="inboxLayout">
          <aside aria-label="Conversations">
            {result.data?.threads.map((t) => (
              <button
                className="outlineAction"
                aria-pressed={t.id === thread.id}
                key={t.id}
                onClick={() => {
                  select(t.id);
                  setMode("Chat");
                }}
              >
                <b>{t.contact}</b>
                <small>{t.title}</small>
              </button>
            ))}
          </aside>
          <div className="conversation">
            <h2>{thread.title}</h2>
            <p>{thread.contact}</p>
            <div className="categoryStrip scrollChips">
              {(["Chat", "Appointment", "Reservation"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setMode(t)}
                  aria-pressed={mode === t}
                >
                  <Icon
                    name={
                      t === "Chat"
                        ? "message"
                        : t === "Appointment"
                          ? "calendar"
                          : "lock"
                    }
                  />
                  {t}
                </button>
              ))}
            </div>
            {mode === "Chat" && (
              <>
                <ol className="messageFeed">
                  {result.data?.messages
                    .filter((m) => m.conversation_id === thread.id)
                    .map((m) => (
                      <li key={m.id} className={m.mine ? "outgoing" : ""}>
                        <b>{m.mine ? "You" : thread.contact}</b>
                        <span>{m.body}</span>
                        <small>{displayTime(m.created_at)}</small>
                      </li>
                    ))}
                </ol>
                <form
                  className="dealForm"
                  onSubmit={form((f) => ({
                    operation: "send-message",
                    body: f.get("body"),
                  }))}
                >
                  <label>
                    Message
                    <textarea name="body" required maxLength={2000} />
                  </label>
                  <button disabled={busy}>Send message</button>
                </form>
              </>
            )}
            {mode === "Appointment" && (
              <>
                {thread.available_from && thread.available_until && (
                  <p>
                    Seller available {displayTime(thread.available_from)} to{" "}
                    {displayTime(thread.available_until)}.
                  </p>
                )}
                {thread.collect_by && (
                  <p>Collect by {displayTime(thread.collect_by)}.</p>
                )}
                {thread.status === "PUBLISHED" && (
                  <form
                    className="dealForm"
                    onSubmit={form((f) => ({
                      operation: "propose-appointment",
                      kind: f.get("kind"),
                      startsAt: new Date(String(f.get("start"))).toISOString(),
                      endsAt: new Date(String(f.get("end"))).toISOString(),
                    }))}
                  >
                    <label>
                      Appointment type
                      <select name="kind">
                        <option value="INSPECTION">Inspection</option>
                        {canPickup && <option value="PICKUP">Pickup</option>}
                      </select>
                    </label>
                    <label>
                      Start time
                      <input name="start" type="datetime-local" required />
                    </label>
                    <label>
                      End time
                      <input name="end" type="datetime-local" required />
                    </label>
                    <button disabled={busy}>Propose appointment</button>
                  </form>
                )}
                {appointments.map((a) => (
                  <div className="demoRow" key={a.id}>
                    <div>
                      <strong>
                        {a.kind === "PICKUP" ? "Pickup" : "Inspection"}
                      </strong>
                      <small>
                        {displayTime(a.starts_at)} to {displayTime(a.ends_at)}
                      </small>
                    </div>
                    <span className="statusPill">
                      {a.status === "NO_SHOW" ? "Missed pickup" : a.status}
                    </span>
                    {a.can_report_missed && (
                      <details className="handoverPanel">
                        <summary>Report missed pickup</summary>
                        <form
                          className="dealForm"
                          onSubmit={form((fields) => ({
                            operation: "report-missed-appointment",
                            appointmentId: a.id,
                            agree: fields.get("agree") === "on",
                          }))}
                        >
                          <p>
                            If there is a handover claim or dispute, the
                            reservation stays on hold.
                          </p>
                          <label className="dealCheck">
                            <input type="checkbox" name="agree" required />
                            The pickup did not take place.
                          </label>
                          <button disabled={busy}>Record missed pickup</button>
                        </form>
                      </details>
                    )}
                    {a.status === "PROPOSED" && !a.mine && (
                      <>
                        <button
                          disabled={busy}
                          onClick={() =>
                            action({
                              operation: "respond-appointment",
                              id: a.id,
                              decision: "ACCEPT",
                            })
                          }
                        >
                          Confirm appointment
                        </button>
                        <button
                          className="outlineAction"
                          disabled={busy}
                          onClick={() =>
                            action({
                              operation: "respond-appointment",
                              id: a.id,
                              decision: "DECLINE",
                            })
                          }
                        >
                          Decline
                        </button>
                      </>
                    )}
                    {a.upcoming &&
                      ["PROPOSED", "CONFIRMED"].includes(a.status) && (
                        <button
                          className="outlineAction"
                          disabled={busy}
                          onClick={() =>
                            action({
                              operation: "respond-appointment",
                              id: a.id,
                              decision: "CANCEL",
                            })
                          }
                        >
                          Cancel appointment
                        </button>
                      )}
                    {a.upcoming && a.status === "CONFIRMED" && (
                      <RescheduleControls
                        appointment={a}
                        pending={result.data?.appointmentChanges?.find(
                          (change) => change.appointment_id === a.id,
                        )}
                        canRequest={thread.status === "PUBLISHED"}
                        busy={busy}
                        send={action}
                      />
                    )}
                  </div>
                ))}
              </>
            )}
            {mode === "Reservation" && (
              <>
                <p>
                  Request a hold for this item. The seller confirms the amount
                  and the hold lasts up to 24 hours.
                </p>
                {thread.buyer &&
                  !canPickup &&
                  !awaiting &&
                  thread.status === "PUBLISHED" && (
                    <form
                      className="dealForm"
                      key={thread.id}
                      onSubmit={form((f) => ({
                        operation: "request-reservation",
                        amount: range ? f.get("amount") : thread.price_amount,
                        agree: f.get("agree") === "on",
                      }))}
                    >
                      {range ? (
                        <label>
                          Offer in AED ({range.min}–{range.max})
                          <input
                            name="amount"
                            type="number"
                            min={range.min}
                            max={range.max}
                            step="0.01"
                            defaultValue={thread.price_amount}
                            required
                          />
                        </label>
                      ) : (
                        <p>
                          {thread.price_type === "FREE"
                            ? "Free collection"
                            : "AED " + thread.price_amount}
                        </p>
                      )}
                      <label className="dealCheck">
                        <input name="agree" type="checkbox" required />I agree
                        to the amount and collection terms.
                      </label>
                      <button disabled={busy}>Request reservation</button>
                    </form>
                  )}
                {reserves.map((r) => (
                  <div className="demoRow" key={r.id}>
                    <div>
                      <strong>
                        {Number(r.amount) === 0 ? "Free" : "AED " + r.amount}
                      </strong>
                      <small>
                        {r.resolved_at
                          ? "Reviewed " + displayTime(r.resolved_at)
                          : r.status === "DISPUTED" || r.status === "NO_SHOW"
                            ? null
                            : r.completed_at
                              ? "Completed " + displayTime(r.completed_at)
                              : r.confirmed_by_me || r.confirmed_by_peer
                                ? "Handover confirmation started"
                                : "Expires " + displayTime(r.expires_at)}
                      </small>
                    </div>
                    <span className="statusPill">
                      {r.dispute_status || r.status === "NO_SHOW"
                        ? reservationStatus(r)
                        : r.status}
                    </span>
                    {r.status === "REQUESTED" && !thread.buyer && (
                      <>
                        <button
                          disabled={busy}
                          onClick={() =>
                            action({
                              operation: "respond-reservation",
                              id: r.id,
                              decision: "ACCEPT",
                            })
                          }
                        >
                          Confirm reservation
                        </button>
                        <button
                          className="outlineAction"
                          disabled={busy}
                          onClick={() =>
                            action({
                              operation: "respond-reservation",
                              id: r.id,
                              decision: "DECLINE",
                            })
                          }
                        >
                          Decline
                        </button>
                      </>
                    )}
                    {!r.confirmed_by_me &&
                      !r.confirmed_by_peer &&
                      ["REQUESTED", "ACTIVE"].includes(r.status) && (
                        <button
                          className="outlineAction"
                          disabled={busy}
                          onClick={() =>
                            action({
                              operation: "respond-reservation",
                              id: r.id,
                              decision: "CANCEL",
                            })
                          }
                        >
                          Cancel reservation
                        </button>
                      )}
                    {r.status === "ACTIVE" && (
                      <>
                        <HandoverForm
                          reservation={r}
                          buyer={thread.buyer}
                          busy={busy}
                          submit={form}
                        />
                        <DisputeForm
                          reservation={r}
                          busy={busy}
                          action={action}
                        />
                      </>
                    )}
                    {r.status === "DISPUTED" && (
                      <p className="handoverPanel">
                        The listing stays reserved while this case is reviewed.
                      </p>
                    )}
                    {r.dispute_status === "RELEASED" && (
                      <p className="handoverPanel">
                        An administrator released this reservation. The exchange
                        remains unconfirmed.
                      </p>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

const disputeFields = z.object({
  reason: z.enum(["ITEM", "CASH", "OTHER"]),
  description: z.string().trim().min(1).max(1000),
});
function DisputeForm({
  reservation,
  busy,
  action,
}: {
  reservation: Reservation;
  busy: boolean;
  action: (values: Record<string, unknown>) => Promise<boolean>;
}) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<z.infer<typeof disputeFields>>();
  return (
    <details className="handoverPanel">
      <summary>Report a handover problem</summary>
      <form
        className="dealForm"
        onSubmit={handleSubmit(async (values) => {
          const parsed = disputeFields.safeParse(values);
          if (!parsed.success) {
            setError("description", {
              message: "Describe the problem in 1 to 1,000 characters.",
            });
            return;
          }
          if (
            await action({
              operation: "open-handover-dispute",
              reservationId: reservation.id,
              ...parsed.data,
            })
          )
            reset();
        })}
      >
        <p>
          Your community administrator can review your description and messages
          already sent in this conversation.
        </p>
        <label>
          Reason
          <select {...register("reason")}>
            <option value="ITEM">Item handover</option>
            {Number(reservation.amount) > 0 && (
              <option value="CASH">Cash amount</option>
            )}
            <option value="OTHER">Other</option>
          </select>
        </label>
        <label>
          What happened?
          <textarea
            {...register("description")}
            maxLength={1000}
            required
            aria-invalid={!!errors.description}
          />
        </label>
        <Feedback>{errors.description?.message}</Feedback>
        <button disabled={busy}>Submit dispute</button>
      </form>
    </details>
  );
}

function RescheduleControls({
  appointment,
  pending,
  canRequest,
  busy,
  send,
}: {
  appointment: Appointment;
  pending?: AppointmentChange;
  canRequest: boolean;
  busy: boolean;
  send: (command: Record<string, unknown>) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState(false),
    [error, setError] = useState("");
  if (pending) {
    function respond(decision: "ACCEPT" | "DECLINE" | "CANCEL") {
      return send({
        operation: "respond-appointment-change",
        id: pending?.id,
        decision,
      });
    }
    return (
      <div className="appointmentChange">
        <h3>Proposed new time</h3>
        <p>
          {displayTime(pending.starts_at)} to {displayTime(pending.ends_at)}
        </p>
        {pending.reason && <p>{pending.reason}</p>}
        <small>
          The current appointment remains confirmed until the change is
          accepted.
        </small>
        <div className="formActions">
          {pending.mine ? (
            <button
              className="outlineAction"
              disabled={busy}
              onClick={() => respond("CANCEL")}
            >
              Withdraw request
            </button>
          ) : (
            <>
              <button
                disabled={busy || !canRequest}
                onClick={() => respond("ACCEPT")}
              >
                Accept new time
              </button>
              <button
                className="outlineAction"
                disabled={busy}
                onClick={() => respond("DECLINE")}
              >
                Decline change
              </button>
            </>
          )}
        </div>
      </div>
    );
  }
  if (!canRequest) return null;
  if (!editing)
    return (
      <button
        className="outlineAction"
        disabled={busy}
        onClick={() => setEditing(true)}
      >
        Reschedule
      </button>
    );
  return (
    <form
      className="dealForm appointmentChange"
      onSubmit={async (event) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const start = new Date(String(fields.get("start"))),
          end = new Date(String(fields.get("end")));
        if (
          !Number.isFinite(start.getTime()) ||
          !Number.isFinite(end.getTime()) ||
          start.getTime() >= end.getTime()
        ) {
          setError("Choose an end time after the start time.");
          return;
        }
        setError("");
        if (
          await send({
            operation: "request-appointment-change",
            appointmentId: appointment.id,
            startsAt: start.toISOString(),
            endsAt: end.toISOString(),
            reason: fields.get("reason"),
          })
        )
          setEditing(false);
      }}
    >
      <h3>Propose a new time</h3>
      <label>
        New start time
        <input type="datetime-local" name="start" required />
      </label>
      <label>
        New end time
        <input type="datetime-local" name="end" required />
      </label>
      <label>
        Reason (optional)
        <input name="reason" maxLength={400} />
      </label>
      <Feedback>{error}</Feedback>
      <div className="formActions">
        <button disabled={busy}>Send proposed time</button>
        <button
          type="button"
          className="outlineAction"
          disabled={busy}
          onClick={() => setEditing(false)}
        >
          Back
        </button>
      </div>
    </form>
  );
}

function HandoverForm({
  reservation,
  buyer,
  busy,
  submit,
}: {
  reservation: Reservation;
  buyer: boolean;
  busy: boolean;
  submit: (
    read: (fields: FormData) => Record<string, unknown>,
  ) => (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
}) {
  if (reservation.confirmed_by_me)
    return (
      <p className="handoverPanel" role="status">
        You confirmed handover. Waiting for the other participant.
      </p>
    );
  const paid = Number(reservation.amount) > 0;
  return (
    <form
      className="dealForm handoverPanel"
      onSubmit={submit((fields) => ({
        operation: "confirm-handover",
        reservationId: reservation.id,
        itemConfirmed: fields.get("item") === "on",
        agree: fields.get("agree") === "on",
        ...(paid
          ? {
              cashConfirmed: fields.get("cash") === "on",
              amount: fields.get("amount"),
            }
          : {}),
        note: fields.get("note"),
      }))}
    >
      <h3>Confirm handover</h3>
      {reservation.confirmed_by_peer && (
        <p>The other participant has confirmed.</p>
      )}
      <label className="dealCheck">
        <input name="item" type="checkbox" required />
        {buyer ? "I received the item." : "I handed over the item."}
      </label>
      {paid && (
        <>
          <label className="dealCheck">
            <input name="cash" type="checkbox" required />
            {buyer ? "I paid in cash." : "I received cash."}
          </label>
          <label>
            Cash amount in AED
            <input
              name="amount"
              type="number"
              step="0.01"
              min="0.01"
              max="9999999999.99"
              required
              defaultValue={reservation.amount}
            />
          </label>
        </>
      )}
      <label>
        Notes (optional)
        <input name="note" maxLength={400} />
      </label>
      <label className="dealCheck">
        <input name="agree" type="checkbox" required />I confirm these details
        are correct.
      </label>
      <button disabled={busy}>Confirm handover</button>
    </form>
  );
}
