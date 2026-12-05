"use client";
import { useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { Icon } from "../administration/shop-shell";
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
};
type InboxData = {
  threads: Thread[];
  messages: Message[];
  appointments: Appointment[];
  appointmentChanges?: AppointmentChange[];
  reservations: Reservation[];
};
type Mode = "Chat" | "Appointment" | "Reservation";
type Props = { data: Workspace; send: Send; threadId: string; mode: Mode };
export function Inbox(props: Props) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <ConversationView key={props.threadId + props.mode} {...props} />
    </QueryClientProvider>
  );
}
function ConversationView({ data, send, threadId, mode: initialMode }: Props) {
  const [active, select] = useState(threadId),
    [mode, setMode] = useState<Mode>(initialMode),
    [busy, setBusy] = useState(false);
  const result = useQuery<InboxData>({
    queryKey: ["conversations", data.scope],
    refetchInterval: 5000,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await fetch("/api/v1/conversations", {
        signal,
        cache: "no-store",
      });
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
      <h1>Chat</h1>
      {result.isError && (
        <p role="alert">
          Unable to load your conversations.{" "}
          <button onClick={() => result.refetch()}>Retry</button>
        </p>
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
                    <span className="statusPill">{a.status}</span>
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
                      <small>Expires {displayTime(r.expires_at)}</small>
                    </div>
                    <span className="statusPill">{r.status}</span>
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
                    {["REQUESTED", "ACTIVE"].includes(r.status) && (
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
      {error && <p role="alert">{error}</p>}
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
