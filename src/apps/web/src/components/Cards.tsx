import Link from "next/link";
import Image from "next/image";
import { Item, price } from "../features/listings/catalogue";

export function Cards({ items }: { items: Item[] }) {
  return (
    <div className="items">
      {items.map((item) => (
        <Link
          className="item"
          key={item.id}
          href={"/reference/listing/" + item.id}
        >
          <Image
            src={item.photo}
            alt={item.title}
            width={500}
            height={375}
            unoptimized
          />
          <div>
            <h3>{item.title}</h3>
            <strong>{price(item)}</strong>
          </div>
        </Link>
      ))}
    </div>
  );
}
