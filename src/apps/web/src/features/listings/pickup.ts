export function priceRange(amount: string) {
  const cents = Math.round(Number(amount) * 100);
  return {
    min: (Math.ceil((cents * 9) / 10) / 100).toFixed(2),
    max: (Math.floor((cents * 11) / 10) / 100).toFixed(2),
  };
}
export function displayTime(value: string) {
  return new Intl.DateTimeFormat("en-AE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
