"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="panel"><h1>Page unavailable</h1><p role="alert">Veyra could not load this page.</p><button onClick={reset}>Try again</button></div>;
}
