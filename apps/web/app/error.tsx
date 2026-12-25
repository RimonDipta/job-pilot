"use client";
export default function ErrorBoundary({ reset }: { reset: () => void }) {
  return (
    <main className="p-8">
      <h1>Unable to load this page.</h1>
      <button className="mt-4 underline" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
