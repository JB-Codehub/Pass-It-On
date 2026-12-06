import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { TiltScene } from "../features/welcome/tilt-scene";
import styles from "../features/welcome/welcome.module.css";

export const metadata: Metadata = {
  description:
    "Sell, give away and find pre-loved things in your Dubai residential community. Get started with an invitation from your community administrator.",
};

const values = [
  {
    icon: "community",
    title: "Community",
    description:
      "An invite-only space for the people in your residential community.",
  },
  {
    icon: "approve",
    title: "Trust",
    description:
      "Chat privately, agree on collection and confirm the handover together.",
  },
  {
    icon: "box",
    title: "Share",
    description:
      "Sell what you no longer need or give it away to someone nearby.",
  },
];

const steps = [
  [
    "Accept your invitation",
    "Open the link or scan the QR code shared by your community administrator. Create your account and follow your community’s approval process.",
  ],
  [
    "Find something or list your own",
    "Browse what neighbours have shared. To post an item, add photos and set a price or mark it as free.",
  ],
  [
    "Arrange collection",
    "Message your neighbour to agree on pickup. When the item changes hands, both of you can confirm the handover.",
  ],
];

function Wordmark() {
  return (
    <Link href="/" className={styles.brand} aria-label="Pass It On home">
      <Image
        src="/assets/brand/brand-mark.webp"
        alt=""
        width={38}
        height={38}
      />
      <span>Pass It On</span>
    </Link>
  );
}

export default function Index() {
  return (
    <div className={styles.landing}>
      <a className={styles.skip} href="#content">
        Skip to content
      </a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Wordmark />
          <nav aria-label="Welcome">
            <a href="#marketplace">Marketplace</a>
            <a href="#how-it-works">How it works</a>
            <a href="#invitation">Joining</a>
          </nav>
          <Link className={styles.headerLogin} href="/login">
            Sign in <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </header>
      <main className={styles.main} id="content" tabIndex={-1}>
        <section className={styles.hero} aria-labelledby="welcome-title">
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>
              <span /> Dubai’s neighbourhood marketplace
            </p>
            <h1 id="welcome-title">
              Good things deserve <em>another home.</em>
            </h1>
            <p className={styles.intro}>
              Find a pre-loved favourite, sell something you’ve outgrown, or
              give it to a neighbour who’ll use it.
            </p>
            <div className={styles.actions}>
              <Link href="/login" className={styles.primary}>
                Sign in <span aria-hidden="true">↗</span>
              </Link>
              <a href="#invitation" className={styles.secondary}>
                How to join <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>
          <TiltScene className={styles.heroScene}>
            <div className={styles.orbit} aria-hidden="true" />
            <Image
              className={styles.heroArt}
              src="/assets/welcome/neighbourhood.webp"
              alt="A miniature Dubai neighbourhood with two residents passing a box across a courtyard"
              width={960}
              height={960}
              preload
              sizes="(max-width: 800px) 95vw, 50vw"
            />
            <div className={styles.parcel} aria-hidden="true">
              <div className={styles.parcelMesh}>
                <span />
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
            </div>
            <span className={styles.sceneTag} aria-hidden="true">
              <span>↻</span> Reuse close to home
            </span>
          </TiltScene>
        </section>
        <section
          className={styles.values}
          aria-label="Community, trust and sharing"
        >
          {values.map(({ icon, title, description }) => (
            <div className={styles.value} key={title}>
              <span className={styles.valueIcon}>
                <Image
                  src={`/assets/ui-icons/${icon}.svg`}
                  alt=""
                  width={26}
                  height={26}
                />
              </span>
              <div>
                <h2>{title}</h2>
                <p>{description}</p>
              </div>
            </div>
          ))}
        </section>
        <section
          className={styles.market}
          id="marketplace"
          aria-labelledby="market-title"
        >
          <TiltScene className={styles.marketScene}>
            <Image
              src="/assets/welcome/second-chapter.webp"
              alt="A 3D still life with a pre-loved lounge chair, floor lamp and books"
              width={960}
              height={640}
              sizes="(max-width: 800px) 95vw, 50vw"
            />
          </TiltScene>
          <div className={styles.marketCopy}>
            <p className={styles.eyebrow}>
              <span /> The marketplace
            </p>
            <h2 id="market-title">Someone nearby could use it.</h2>
            <p>
              From a chair that no longer fits to books you’re ready to pass on,
              find a second home for the things you already own.
            </p>
            <ul
              className={styles.marketActions}
              aria-label="Ways to use the marketplace"
            >
              <li>
                <b>Find</b> Browse pre-loved items from neighbours.
              </li>
              <li>
                <b>Sell</b> Set a price and arrange local pickup.
              </li>
              <li>
                <b>Give</b> List something for free and keep it in use.
              </li>
            </ul>
          </div>
        </section>
        <section
          className={styles.how}
          id="how-it-works"
          aria-labelledby="how-title"
        >
          <p className={styles.eyebrow}>
            <span /> From invitation to collection
          </p>
          <h2 id="how-title">How it works</h2>
          <ol className={styles.steps}>
            {steps.map(([title, description], index) => (
              <li key={title}>
                <span aria-hidden="true">{index + 1}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </section>
        <section
          className={styles.invitation}
          id="invitation"
          aria-labelledby="invitation-title"
        >
          <div>
            <p className={styles.eyebrow}>
              <span /> Community access
            </p>
            <h2 id="invitation-title">Have an invitation?</h2>
            <p>
              Open your invitation link or scan your community’s QR code to
              register. Need an invitation? Ask your community administrator.
            </p>
          </div>
          <div className={styles.inviteActions}>
            <Link href="/login" className={styles.primary}>
              Sign in <span aria-hidden="true">↗</span>
            </Link>
            <span>Already have an account?</span>
          </div>
        </section>
      </main>
      <footer className={styles.footer}>
        <Wordmark />
        <p>Good things, another chapter.</p>
        <a href="#content">
          Back to top <span aria-hidden="true">↑</span>
        </a>
      </footer>
    </div>
  );
}
