"use client";
export default function ErrorState({ reset }: { reset: () => void }) {
  return (
    <>
      <h1>Connection unavailable</h1>
      <p>Check your connection and try again.</p>
      <button onClick={reset}>Try again</button>
    </>
  );
}
