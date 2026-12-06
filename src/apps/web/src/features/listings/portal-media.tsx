"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { Feedback } from "../feedback/feedback";
import type { Workspace, Send } from "./portal-types";
export type Upload = { name: string; kind: "image" | "video"; url: string };
export function initials(name: string) {
  const words = name.trim().split(/\s+/);
  return [words[0], ...(words.length > 1 ? [words.at(-1)!] : [])]
    .map((w) => Array.from(w)[0] ?? "")
    .join("")
    .toLocaleUpperCase();
}
async function readFile(file: File): Promise<Upload> {
  const video = file.type === "video/mp4";
  if (!video && !["image/jpeg", "image/webp", "image/png"].includes(file.type))
    throw Error("Choose JPEG, PNG, WebP or MP4.");
  if (file.size > (video ? 6 : 3) * 1024 * 1024)
    throw Error(
      video ? "Choose a video under 6 MB." : "Choose an image under 3 MB.",
    );
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(Error("Unable to read file."));
    reader.readAsDataURL(file);
  });
  return { name: file.name, kind: video ? "video" : "image", url };
}
export function UploadZone({
  files,
  onChange,
  avatar = false,
}: {
  files: Upload[];
  onChange: (files: Upload[]) => void;
  avatar?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false),
    [error, setError] = useState("");
  async function add(input: File[]) {
    try {
      if (!input.length) return;
      const next = avatar
        ? await Promise.all(input.slice(0, 1).map(readFile))
        : [...files, ...(await Promise.all(input.map(readFile)))];
      if (avatar && next[0].kind === "video")
        throw Error("Choose a profile image.");
      if (
        next.length > 8 ||
        next.filter((f) => f.kind === "video").length > 1 ||
        next.reduce((n, f) => n + f.url.length, 0) > 16000000
      )
        throw Error("Choose up to eight files, one video, and 12 MB total.");
      setError("");
      onChange(next);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <>
      <input
        hidden
        ref={ref}
        aria-label={avatar ? "Profile image" : "Listing media"}
        type="file"
        multiple={!avatar}
        accept={
          "image/png,image/jpeg,image/webp" + (avatar ? "" : ",video/mp4")
        }
        onChange={(e) => {
          void add(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      <button
        type="button"
        title={
          avatar ? "Choose or drop a profile image" : "Choose photos or video"
        }
        aria-label={avatar ? "Change profile image" : "Choose photos or video"}
        className={
          (avatar ? "avatarDrop" : "dropZone") + (drag ? " dragging" : "")
        }
        onClick={() => ref.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void add(Array.from(e.dataTransfer.files));
        }}
      >
        <span aria-hidden="true">{avatar ? "✎" : "＋"}</span>
        {!avatar && (
          <>
            <strong>Drop photos or a video here</strong>
            <small>Browse files · first image is the cover</small>
          </>
        )}
      </button>
      <Feedback>{error}</Feedback>
    </>
  );
}
export function Avatar({ data, send }: { data: Workspace; send: Send }) {
  const [picked, setPicked] = useState<Upload[]>([]);
  const [saving, setSaving] = useState(false);
  const src =
    picked[0]?.url ??
    (data.profile.avatar
      ? "data:image/webp;base64," + data.profile.avatar
      : null);
  return (
    <div className="avatarEditor">
      <div className="avatarFace">
        {src ? (
          <Image src={src} alt="Profile" width={52} height={52} unoptimized />
        ) : (
          initials(data.profile.name)
        )}
        <UploadZone files={picked} onChange={setPicked} avatar />
      </div>
      {picked.length > 0 && (
        <>
          <button
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try {
                if (
                  await send({
                    operation: "avatar",
                    communityId: data.scope,
                    version: data.profile.version,
                    photo: picked[0].url.split(",")[1],
                  })
                )
                  setPicked([]);
              } finally {
                setSaving(false);
              }
            }}
          >
            Save photo
          </button>
          <button onClick={() => setPicked([])}>Cancel</button>
        </>
      )}
    </div>
  );
}
