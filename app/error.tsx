"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="page">
      <h1>Something went wrong</h1>
      <p className="lead">This one is on us. Your saved answers and studies are safe.</p>
      <button className="button" onClick={retry}>
        Try again
      </button>
    </main>
  );
}
