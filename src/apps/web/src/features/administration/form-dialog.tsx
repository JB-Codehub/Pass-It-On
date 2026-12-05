"use client";
import { useEffect, useRef } from "react";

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
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="portalDialog"
      aria-labelledby="portal-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="portalDialogHeader">
        <h2 id="portal-dialog-title">{title}</h2>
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
