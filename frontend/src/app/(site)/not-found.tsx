export default function NotFound() {
  return (
    <main className="wrap" style={{ minHeight: "100vh", display: "grid", placeContent: "center", textAlign: "center", gap: 20 }}>
      <h1 style={{ fontSize: 52 }}>We can’t find that page.</h1>
      <p>The rug or page may have been moved.</p>
      <a className="btn pri" href="/" style={{ justifySelf: "center" }}>
        Back to the gallery
      </a>
    </main>
  );
}
