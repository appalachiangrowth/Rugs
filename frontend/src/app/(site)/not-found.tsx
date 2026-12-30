export default function NotFound() {
  return (
    <main className="wrap" style={{ minHeight: "100vh", display: "grid", placeContent: "center", textAlign: "center", gap: 20 }}>
      <h1 style={{ fontSize: 52 }}>Page Not Found</h1>
      <p>The page or rug you’re looking for may have moved or is no longer available.</p>
      <a className="btn pri" href="/" style={{ justifySelf: "center" }}>
        Back to Home
      </a>
    </main>
  );
}
