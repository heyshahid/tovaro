"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="paper">
      <h1>Unable to display this page</h1>
      <button onClick={reset}>Try again</button>
      <a href="mailto:sam@zotirlabs.com">Contact support</a>
    </main>
  );
}
