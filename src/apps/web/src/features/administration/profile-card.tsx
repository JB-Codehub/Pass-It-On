"use client";

import Image from "next/image";
import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { initials } from "../listings/portal-media";

export function ProfileSearch({
  label,
  placeholder,
  onSearch,
}: {
  label: string;
  placeholder: string;
  onSearch: (query: string) => void;
}) {
  return (
    <form
      className="directorySearch"
      role="search"
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(
          String(new FormData(event.currentTarget).get("search") ?? "")
            .trim()
            .toLowerCase(),
        );
      }}
    >
      <label>
        <Search size={18} aria-hidden="true" />
        <input
          name="search"
          type="search"
          aria-label={label}
          placeholder={placeholder}
          onInput={(event) => {
            if (!event.currentTarget.value) onSearch("");
          }}
        />
      </label>
      <button type="submit">Search</button>
    </form>
  );
}

export function ProfileFace({
  name,
  photo,
}: {
  name: string;
  photo?: string | null;
}) {
  return (
    <span className="directoryFace" aria-hidden="true">
      {photo ? (
        <Image src={photo} alt="" width={56} height={56} unoptimized />
      ) : (
        initials(name) || "?"
      )}
    </span>
  );
}

export function ProfileCard({
  name,
  photo,
  status,
  active,
  lastLogin,
  detail,
  action,
}: {
  name: string;
  photo?: string | null;
  status: string;
  active: boolean;
  lastLogin?: string | null;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <article className="directoryCard">
      <ProfileFace name={name} photo={photo} />
      <h3>{name}</h3>
      {detail && <p>{detail}</p>}
      <span className="directoryStatus" data-active={active}>
        {status}
      </span>
      <small>
        Last sign-in{" "}
        {lastLogin ? (
          <time dateTime={lastLogin}>
            {new Intl.DateTimeFormat("en-AE", {
              dateStyle: "medium",
              timeStyle: "short",
              timeZone: "Asia/Dubai",
            }).format(new Date(lastLogin))}{" "}
            GST
          </time>
        ) : (
          "Never"
        )}
      </small>
      {action}
    </article>
  );
}
