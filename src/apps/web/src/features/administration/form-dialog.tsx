"use client";
import { useId, useLayoutEffect, useRef } from "react";

export function FormDialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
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
      className="portalDialog"
      aria-labelledby={titleId}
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
