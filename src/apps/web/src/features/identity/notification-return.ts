export function safeNotificationReturn(value: unknown) {
  return typeof value === "string" &&
    /^\/notifications(?:\?open=[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})?$/i.test(
      value,
    )
    ? value
    : undefined;
}
