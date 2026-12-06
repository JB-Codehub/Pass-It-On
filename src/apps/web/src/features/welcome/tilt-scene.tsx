"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import styles from "./welcome.module.css";

export function TiltScene({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  const layer = useRef<HTMLDivElement>(null);

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (
      event.pointerType !== "mouse" ||
      !window.matchMedia("(prefers-reduced-motion: no-preference)").matches
    )
      return;
    const { left, top, width, height } =
      event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - left) / width - 0.5;
    const y = (event.clientY - top) / height - 0.5;
    layer.current?.style.setProperty("--tilt-x", `${-y * 14}deg`);
    layer.current?.style.setProperty("--tilt-y", `${x * 16}deg`);
  }

  function reset() {
    layer.current?.style.removeProperty("--tilt-x");
    layer.current?.style.removeProperty("--tilt-y");
  }

  return (
    <div
      className={`${styles.scene} ${className}`}
      onPointerMove={tilt}
      onPointerLeave={reset}
      onPointerCancel={reset}
    >
      <div className={styles.sceneLayer} ref={layer} data-tilt-layer="">
        {children}
      </div>
    </div>
  );
}
