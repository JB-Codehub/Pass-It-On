import Image from "next/image";
import Link from "next/link";
import { Cards } from "../../../components/Cards";
import { items } from "../../../features/listings/catalogue";
export default function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <p className="overline">The community marketplace</p>
          <h1>
            Good things,
            <br />
            <em>another chapter.</em>
          </h1>
          <p>
            Buy, sell and give things a second life with neighbours in Garden
            Heights.
          </p>
          <Link className="button" href="/reference/marketplace">
            Explore marketplace
          </Link>{" "}
          <Link className="quiet" href="/reference/sell">
            List an item
          </Link>
        </div>
        <Image
          priority
          src="/assets/welcome/neighbourhood-handover.webp"
          width={850}
          height={650}
          alt="Neighbours exchanging a box in a shared community garden"
        />
      </section>
      <section>
        <div className="sectionHead">
          <h2>Latest in the neighbourhood</h2>
          <Link href="/reference/marketplace">View all</Link>
        </div>
        <Cards items={items.slice(0, 4)} />
      </section>
      <section>
        <h2>Free to a neighbour</h2>
        <Cards items={items.filter((i) => i.priceType === "FREE")} />
      </section>
    </>
  );
}

