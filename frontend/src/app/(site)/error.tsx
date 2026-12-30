"use client";

export default function SiteError() {
  return (
    <main className="wrap" style={{ minHeight: "100vh", display: "grid", placeContent: "center", textAlign: "center", gap: 20 }}>
      <h1 style={{ fontSize: 46 }}>We’ll Be Right Back</h1>
      <p>Our site is temporarily unavailable. Please try again in a few minutes.</p>
      <a className="btn pri" href="" style={{ justifySelf: "center" }}>
        Try Again
      </a>
    </main>
  );
}
