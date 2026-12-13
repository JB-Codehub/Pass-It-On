"use client";
import { useId, useLayoutEffect, useRef } from "react";

export function FormDialog({
  title,
  onClose,
  children,
  closeOnBackdrop = false,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  closeOnBackdrop?: boolean;
  wide?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    return () => {
      if (element?.open) element.close();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className={wide ? "portalDialog portalDialogWide" : "portalDialog"}
      aria-labelledby={titleId}
      onClick={(event) => {
        if (!closeOnBackdrop || event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          onClose();
      }}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="portalDialogHeader">
        <h2 id={titleId}>{title}</h2>
        <button
          type="button"
          className="outlineAction"
          onClick={onClose}
          aria-label="Close form"
        >
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}
