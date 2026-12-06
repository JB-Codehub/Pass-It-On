import type { ReactNode } from "react";

export function Feedback({
  children,
  tone = "error",
  reserve = false,
  id,
}: {
  children?: ReactNode;
  tone?: "error" | "warning" | "success";
  reserve?: boolean;
  id?: string;
}) {
  return (
    <div
      className={reserve ? "feedbackSlot feedbackSlotReserved" : "feedbackSlot"}
      id={id}
      role={tone === "error" ? "alert" : "status"}
      aria-atomic="true"
    >
      {children && (
        <div className="feedbackMessage" data-tone={tone}>
          <strong>
            {tone === "error"
              ? "Error"
              : tone === "warning"
                ? "Warning"
                : "Success"}
          </strong>
          <div>{children}</div>
        </div>
      )}
    </div>
  );
}
