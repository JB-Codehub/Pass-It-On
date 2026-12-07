"use client";

import Link from "next/link";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { safeLandingReturn } from "./sections";

const Session = createContext(false);
const subscribe = (callback: () => void) => {
  window.addEventListener("hashchange", callback);
  window.addEventListener("popstate", callback);
  return () => {
    window.removeEventListener("hashchange", callback);
    window.removeEventListener("popstate", callback);
  };
};
const readHash = () => window.location.hash;
const serverHash = () => "";
export function useLandingHash() {
  return useSyncExternalStore(subscribe, readHash, serverHash);
}

export function LandingSession({ children }: { children: ReactNode }) {
  const [approved, setApproved] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/v1/auth/me", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) return;
        const membership = await response.json();
        setApproved(
          membership.status === "APPROVED" &&
            membership.communityStatus === "ACTIVE",
        );
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return <Session.Provider value={approved}>{children}</Session.Provider>;
}

export function LandingSignIn({
  children,
  className,
  section,
  onClick,
}: {
  children: ReactNode;
  className: string;
  section?: string;
  onClick?: () => void;
}) {
  const hash = useLandingHash();
  const approved = useContext(Session);
  const returnTo = safeLandingReturn("/" + (section ?? hash));
  const href = approved
    ? "/marketplace"
    : returnTo
      ? "/login?returnTo=" + encodeURIComponent(returnTo)
      : "/login";
  return (
    <Link href={href} className={className} onClick={onClick}>
      {approved ? "Open marketplace" : children}
    </Link>
  );
}
