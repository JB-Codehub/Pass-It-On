import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { items, price } from "../../../../features/listings/catalogue";
export default async function Details({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const item = items.find((i) => i.id === id);
  if (!item) notFound();
  return (
    <>
      <Link href="/reference/marketplace">Back to marketplace</Link>
      <section className="detail">
        <Image
          src={item.photo}
          alt={item.title}
          width={800}
          height={600}
          unoptimized
        />
        <div>
          <p className="overline">Garden Heights · Demo item</p>
          <h1>{item.title}</h1>
          <h2>{price(item)}</h2>
          <p>{item.priceType === "FREE" ? "Giveaway" : "Open to offers"}</p>
          <hr />
          <h3>About this item</h3>
          <p>{item.description}</p>
        </div>
      </section>
    </>
  );
}
