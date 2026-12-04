import { Cards } from "../../../components/Cards";
import { items } from "../../../features/listings/catalogue";
export default async function Marketplace({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; price?: string; sort?: string }>;
}) {
  const { q = "", price = "", sort = "" } = await searchParams;
  const matches = items.filter(
    (i) =>
      i.title.toLowerCase().includes(String(q).trim().toLowerCase()) &&
      (price !== "free" || i.priceType === "FREE"),
  );
  if (sort === "lowest") matches.sort((a, b) => a.priceAmount - b.priceAmount);
  return (
    <>
      <p className="overline">Garden Heights</p>
      <h1>Marketplace</h1>
      <form className="filters">
        <label>
          Search items
          <input name="q" defaultValue={q} placeholder="Try sofa or bicycle" />
        </label>
        <label>
          Price
          <select aria-label="Price" name="price" defaultValue={price}>
            <option value="">Any price</option>
            <option value="free">Free</option>
          </select>
        </label>
        <label>
          Sort
          <select aria-label="Sort" name="sort" defaultValue={sort}>
            <option value="">Featured</option>
            <option value="lowest">Lowest price</option>
          </select>
        </label>
        <button>Apply</button>
      </form>
      <p>
        {matches.length} {matches.length === 1 ? "item" : "items"}
      </p>
      {matches.length ? (
        <Cards items={matches} />
      ) : (
        <p>
          No matching items. <a href="/reference/marketplace">Clear filters</a>
        </p>
      )}
    </>
  );
}

