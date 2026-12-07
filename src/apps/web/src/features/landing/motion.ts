"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let registered = false;

export function ensureGsapRegistered() {
  if (typeof window !== "undefined" && !registered) {
    gsap.registerPlugin(ScrollTrigger);
    registered = true;
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function TextReveal(
  targets: gsap.TweenTarget,
  options?: {
    delay?: number;
    stagger?: number;
    duration?: number;
    scrollTrigger?: ScrollTrigger.Vars;
  },
) {
  if (prefersReducedMotion()) return null;
  ensureGsapRegistered();
  return gsap.fromTo(
    targets,
    { yPercent: 105, opacity: 0 },
    {
      yPercent: 0,
      opacity: 1,
      duration: options?.duration ?? 0.75,
      delay: options?.delay ?? 0,
      stagger: options?.stagger ?? 0.08,
      ease: "power3.out",
      clearProps: "transform",
      scrollTrigger: options?.scrollTrigger,
    },
  );
}

export function ImageMaskReveal(
  target: gsap.TweenTarget,
  options?: {
    delay?: number;
    duration?: number;
    scrollTrigger?: ScrollTrigger.Vars;
  },
) {
  if (prefersReducedMotion()) return null;
  ensureGsapRegistered();
  return gsap.fromTo(
    target,
    { clipPath: "inset(12% 0% 12% 0%)", scale: 1.04, opacity: 0.85 },
    {
      clipPath: "inset(0% 0% 0% 0%)",
      scale: 1,
      opacity: 1,
      duration: options?.duration ?? 0.8,
      delay: options?.delay ?? 0,
      ease: "power3.out",
      clearProps: "clipPath,transform",
      scrollTrigger: options?.scrollTrigger,
    },
  );
}

export function FadeUp(
  targets: gsap.TweenTarget,
  options?: {
    delay?: number;
    stagger?: number;
    y?: number;
    scrollTrigger?: ScrollTrigger.Vars;
  },
) {
  if (prefersReducedMotion()) return null;
  ensureGsapRegistered();
  return gsap.fromTo(
    targets,
    { y: options?.y ?? 24, opacity: 0 },
    {
      y: 0,
      opacity: 1,
      duration: 0.65,
      delay: options?.delay ?? 0,
      stagger: options?.stagger ?? 0.07,
      ease: "power2.out",
      clearProps: "transform",
      scrollTrigger: options?.scrollTrigger,
    },
  );
}

export function StaggerChildren(
  targets: gsap.TweenTarget,
  trigger: Element | string,
  stagger = 0.08,
) {
  return FadeUp(targets, {
    stagger,
    scrollTrigger: {
      trigger,
      start: "top 82%",
      once: true,
    },
  });
}

export function ImageParallax(
  target: gsap.TweenTarget,
  trigger: Element | string,
  yPercent = -8,
) {
  if (prefersReducedMotion()) return null;
  ensureGsapRegistered();
  const mm = gsap.matchMedia();
  mm.add("(min-width: 1024px)", () => {
    gsap.to(target, {
      yPercent,
      ease: "none",
      scrollTrigger: {
        trigger,
        start: "top bottom",
        end: "bottom top",
        scrub: true,
      },
    });
  });
  return mm;
}

export function SVGPathDraw(path: SVGGeometryElement | null, duration = 0.6) {
  if (!path || prefersReducedMotion()) return null;
  const length = path.getTotalLength();
  gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
  return gsap.to(path, {
    strokeDashoffset: 0,
    duration,
    ease: "power2.out",
  });
}

export function attachMagneticButton(el: HTMLElement | null, strength = 0.22) {
  if (!el || typeof window === "undefined") return () => {};
  if (
    prefersReducedMotion() ||
    window.matchMedia("(pointer: coarse)").matches
  ) {
    return () => {};
  }
  const onMove = (e: MouseEvent) => {
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) * strength;
    const y = (e.clientY - rect.top - rect.height / 2) * strength;
    gsap.to(el, { x, y, duration: 0.25, ease: "power2.out" });
  };
  const onLeave = () => {
    gsap.to(el, { x: 0, y: 0, duration: 0.35, ease: "elastic.out(1, 0.5)" });
  };
  el.addEventListener("mousemove", onMove);
  el.addEventListener("mouseleave", onLeave);
  return () => {
    el.removeEventListener("mousemove", onMove);
    el.removeEventListener("mouseleave", onLeave);
  };
}
