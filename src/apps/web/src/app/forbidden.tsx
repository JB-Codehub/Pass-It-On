import Link from "next/link";
export default function Forbidden() {
  return (
    <main>
      <h1>Community access restricted</h1>
      <p>An active, approved membership is required.</p>
      <Link href="/pending">Check membership status</Link>
    </main>
  );
}
