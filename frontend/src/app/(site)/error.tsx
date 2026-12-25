"use client";

export default function SiteError() {
  return (
    <main className="wrap" style={{ minHeight: "100vh", display: "grid", placeContent: "center", textAlign: "center", gap: 20 }}>
      <h1 style={{ fontSize: 46 }}>We’ll be right back.</h1>
      <p>The gallery is having a short break. Please try again in a minute.</p>
      <a className="btn pri" href="" style={{ justifySelf: "center" }}>
        Try again
      </a>
    </main>
  );
}
