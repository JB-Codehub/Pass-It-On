const sections = new Set([
  "#discover",
  "#statement",
  "#marketplace",
  "#how-it-works",
  "#trust",
  "#experience",
  "#offers",
  "#services",
  "#community",
  "#onboarding",
]);

export function safeLandingReturn(value: unknown) {
  if (
    typeof value === "string" &&
    value.startsWith("/") &&
    sections.has(value.slice(1))
  )
    return value;
}
