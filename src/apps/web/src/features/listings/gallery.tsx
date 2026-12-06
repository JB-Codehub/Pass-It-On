"use client";
import { useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { Icon } from "../administration/shop-shell";
import { displayTime, priceRange } from "./pickup";
import type { Product } from "./portal-types";
const source = (id: string) => "/api/v1/media/" + id;
export function Gallery({
  item,
  contact,
  bookmark,
}: {
  item: Product;
  contact?: (mode: "Chat" | "Appointment" | "Reservation") => void;
  bookmark?: ReactNode;
}) {
  const range =
    item.price_type === "NEGOTIABLE" ? priceRange(item.price_amount) : null;
  const [pos, setPos] = useState(0);
  const f = item.media[pos];
  const touch = useRef<number | null>(null);
  const step = (n: number) =>
    setPos((p) => (p + n + item.media.length) % item.media.length);
  return (
    <section className="productSpread">
      <div
        onTouchStart={(e) => {
          touch.current = e.changedTouches[0].clientX;
        }}
        onTouchEnd={(e) => {
          const start = touch.current;
          touch.current = null;
          if (start === null || f.type === "video/mp4") return;
          const dx = e.changedTouches[0].clientX - start;
          if (Math.abs(dx) > 55) step(dx < 0 ? 1 : -1);
        }}
      >
        {f.type === "video/mp4" ? (
          <video controls playsInline src={source(f.id)} />
        ) : (
          <Image
            src={source(f.id)}
            alt={item.title}
            width={850}
            height={650}
            unoptimized
          />
        )}
        {item.media.length > 1 && (
          <div className="galleryControls">
            <button
              aria-label="Previous media"
              onClick={() =>
                setPos((pos + item.media.length - 1) % item.media.length)
              }
            >
              ‹
            </button>
            <span aria-live="polite">
              {pos + 1} / {item.media.length}
            </span>
            <button
              aria-label="Next media"
              onClick={() => setPos((pos + 1) % item.media.length)}
            >
              ›
            </button>
          </div>
        )}
      </div>
      <div>
        <p className="overline">{item.category}</p>
        <h2>{item.title}</h2>
        {bookmark}
        <p className="price">
          {item.price_type === "FREE" ? "Free" : "AED " + item.price_amount}
        </p>
        <p>{item.condition}</p>
        <hr />
        <p>{item.description}</p>
        {range && (
          <p>
            Negotiable · AED {range.min}–{range.max}
          </p>
        )}
        {item.available_from && item.available_until && (
          <p>
            <strong>Seller availability</strong>
            <br />
            {displayTime(item.available_from)} to{" "}
            {displayTime(item.available_until)}
          </p>
        )}
        {item.collect_by && (
          <p>
            <strong>Collect by</strong>
            <br />
            {displayTime(item.collect_by)}
          </p>
        )}
        {contact && (
          <div className="listingActions">
            <button className="iconAction" onClick={() => contact("Chat")}>
              <Icon name="message" /> Chat with seller
            </button>
            <button
              className="outlineAction"
              onClick={() => contact("Appointment")}
            >
              <Icon name="calendar" /> Book appointment
            </button>
            <button
              className="outlineAction"
              disabled={item.reserved}
              onClick={() => contact("Reservation")}
            >
              <Icon name="lock" /> {item.reserved ? "Reserved" : "Reserve item"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
