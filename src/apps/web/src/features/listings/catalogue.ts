import fixtures from "../../../../../seed/demo-listings.json";
export const items = fixtures.map((item) => ({
  ...item,
  id: item.photo.split("/").pop()!.replace(".webp", ""),
}));
export type Item = (typeof items)[number];
export const price = (item: Item) =>
  item.priceType === "FREE"
    ? "Free"
    : "AED " + item.priceAmount.toLocaleString("en");
