"use client";

import { useId, useState } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";

export function CategorySelect({
  categories,
  label,
  hint,
  registration,
  initial = "",
}: {
  categories: { id: string; name: string; status?: string }[];
  label: string;
  hint: string;
  registration: UseFormRegisterReturn;
  initial?: string;
}) {
  const id = useId();
  const [query, search] = useState("");
  const [selection, setSelection] = useState(initial);
  const filtered = categories.filter(
    (entry) =>
      entry.status === "ACTIVE" &&
      (entry.id === selection ||
        entry.name.toLowerCase().includes(query.trim().toLowerCase())),
  );
  return (
    <div className="categoryPicker">
      <input
        className="categorySearch"
        type="search"
        aria-label={"Search " + label.toLowerCase() + " options"}
        placeholder="Search categories…"
        value={query}
        onChange={(event) => search(event.target.value)}
      />
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        required
        {...registration}
        onChange={(event) => {
          setSelection(event.currentTarget.value);
          void registration.onChange(event);
        }}
      >
        <option value="">{hint}</option>
        {filtered.map((entry) => (
          <option key={entry.id} value={entry.id}>
            {entry.name}
          </option>
        ))}
      </select>
      {query && filtered.length === 0 && (
        <p role="status">No matching categories.</p>
      )}
    </div>
  );
}
