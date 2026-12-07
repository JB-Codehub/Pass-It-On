"use client";

import { useState } from "react";
import { FormDialog } from "../administration/form-dialog";
import { Icon } from "../administration/shop-shell";
import { displayTime } from "./pickup";

export function dateKey(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((value) => String(value).padStart(2, "0"))
    .join("-");
}
function localInstant(date: Date) {
  return dateKey(date) + "T" + date.toTimeString().slice(0, 5);
}
const monthLabel = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
});
const dayLabel = new Intl.DateTimeFormat("en", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});
const slots = Array.from(
  { length: 96 },
  (_, index) =>
    String(Math.floor(index / 4)).padStart(2, "0") +
    ":" +
    String((index % 4) * 15).padStart(2, "0"),
);

export function AvailabilityRange({
  from,
  until,
  change,
}: {
  from: string;
  until: string;
  change: (from: string, until: string) => void;
}) {
  const [open, setOpen] = useState<"from" | "until" | null>(null);
  return (
    <>
      <div className="availabilityTriggers">
        {(
          [
            ["from", "Available from", from],
            ["until", "Available until", until],
          ] as const
        ).map(([field, label, value]) => (
          <button
            type="button"
            aria-haspopup="dialog"
            className="availabilityTrigger"
            key={field}
            onClick={() => setOpen(field)}
          >
            <Icon name="calendar" />
            <span>
              <strong>{label}</strong>
              <small>
                {value ? displayTime(value) : "Select date and time"}
              </small>
            </span>
          </button>
        ))}
      </div>
      {open && (
        <AvailabilityCalendar
          from={from}
          until={until}
          selectEnd={open === "until"}
          close={() => setOpen(null)}
          apply={(start, end) => {
            change(start, end);
            setOpen(null);
          }}
        />
      )}
    </>
  );
}

function AvailabilityCalendar({
  from,
  until,
  selectEnd,
  close,
  apply,
}: {
  from: string;
  until: string;
  selectEnd: boolean;
  close: () => void;
  apply: (from: string, until: string) => void;
}) {
  const [now] = useState(() => localInstant(new Date()));
  const today = now.slice(0, 10);
  const [month, setMonth] = useState(() => {
    const anchor = (selectEnd ? until || from : from).slice(0, 10);
    const date = new Date((anchor >= today ? anchor : today) + "T12:00");
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const [start, setStart] = useState(from >= now ? from.slice(0, 10) : "");
  const [end, setEnd] = useState(
    from >= now && until > from ? until.slice(0, 10) : "",
  );
  const [startTime, setStartTime] = useState(from.slice(11) || "09:00");
  const [endTime, setEndTime] = useState(until.slice(11) || "17:00");
  const [pickingEnd, setPickingEnd] = useState(selectEnd && from >= now);
  const year = month.getFullYear(),
    index = month.getMonth();
  const offset = (month.getDay() + 6) % 7;
  const days = new Date(year, index + 1, 0).getDate();
  const startOptions = [...new Set([...slots, startTime])].sort();
  const startEligible = (time: string) => !!start && start + "T" + time > now;
  const effectiveStart = startEligible(startTime)
    ? startTime
    : (startOptions.find(startEligible) ?? "");
  const fromValue = start && effectiveStart ? start + "T" + effectiveStart : "";
  const endOptions = [...new Set([...slots, endTime])].sort();
  const endEligible = (time: string) =>
    !!end && !!fromValue && end + "T" + time > fromValue;
  const effectiveEnd = endEligible(endTime)
    ? endTime
    : (endOptions.find(endEligible) ?? "");
  const untilValue = end && effectiveEnd ? end + "T" + effectiveEnd : "";
  function selectDay(day: string) {
    if (!pickingEnd || !start || day < start) {
      setStart(day);
      setEnd("");
      setPickingEnd(true);
      return;
    }
    setEnd(day);
    setPickingEnd(false);
  }
  return (
    <FormDialog title="Choose an availability range" onClose={close}>
      <div className="rangeCalendar">
        <p role="status">
          {pickingEnd
            ? "Choose the last day."
            : "Choose the first day, then the last day."}{" "}
          Times are local.
        </p>
        <div className="calendarToolbar">
          <button
            type="button"
            className="outlineAction"
            aria-label="Previous month"
            disabled={dateKey(month).slice(0, 7) <= today.slice(0, 7)}
            onClick={() => setMonth(new Date(year, index - 1, 1))}
          >
            ‹
          </button>
          <strong aria-live="polite">{monthLabel.format(month)}</strong>
          <button
            type="button"
            className="outlineAction"
            aria-label="Next month"
            onClick={() => setMonth(new Date(year, index + 1, 1))}
          >
            ›
          </button>
        </div>
        <div className="calendarDays">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => (
            <span key={label}>{label}</span>
          ))}
          {Array.from({ length: offset }, (_, i) => (
            <span aria-hidden="true" key={"blank" + i} />
          ))}
          {Array.from({ length: days }, (_, i) => {
            const date = new Date(year, index, i + 1),
              day = dateKey(date);
            const chosen = day === start || day === end;
            return (
              <button
                type="button"
                key={day}
                aria-label={dayLabel.format(date)}
                aria-pressed={chosen}
                aria-current={day === today ? "date" : undefined}
                disabled={day < today}
                data-in-range={!!start && !!end && day > start && day < end}
                onClick={() => selectDay(day)}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <div className="availabilityTriggers">
          <label>
            Start time
            <select
              value={effectiveStart}
              disabled={!start}
              onChange={(e) => setStartTime(e.target.value)}
            >
              {!effectiveStart && <option value="">Select a date</option>}
              {startOptions.map((time) => (
                <option key={time} disabled={!startEligible(time)}>
                  {time}
                </option>
              ))}
            </select>
          </label>
          <label>
            End time
            <select
              value={effectiveEnd}
              disabled={!end}
              onChange={(e) => setEndTime(e.target.value)}
            >
              {!effectiveEnd && (
                <option value="">
                  {end ? "Choose a later day" : "Select a date"}
                </option>
              )}
              {endOptions.map((time) => (
                <option key={time} disabled={!endEligible(time)}>
                  {time}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="formActions">
          <button
            type="button"
            className="outlineAction"
            onClick={() => apply("", "")}
          >
            Clear range
          </button>
          <button
            type="button"
            disabled={!fromValue || !untilValue}
            onClick={() => apply(fromValue, untilValue)}
          >
            Apply dates
          </button>
        </div>
      </div>
    </FormDialog>
  );
}

export { localInstant };
