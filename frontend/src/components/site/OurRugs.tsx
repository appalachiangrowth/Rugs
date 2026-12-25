import type { SiteProps } from "./props";
import RugCard from "./RugCard";

export default function OurRugs({ images, rugs, maxLength, page }: SiteProps) {
  return (
    <section hidden={page !== "rugs"} className="page" data-page="rugs" id="p-rugs">
      <div className="invb">
        <img src={images.rugsHero.url} width={images.rugsHero.width} height={images.rugsHero.height} alt="" decoding="async" />
        <div className="wrap invt">
          <div className="eyebrow">Every rug in the gallery</div>
          <h1>Our Rugs</h1>
          <p>Every rug is shown to scale, so bigger rugs look bigger. Tap any rug for its full details.</p>
          <i />
        </div>
      </div>
      <div className="wrap">
        <div className="toolbar">
          <div className="chips" id="chips">
            <button className="chip on" data-chip="All">
              All
            </button>
            <button className="chip" data-chip="New Arrivals">
              New Arrivals
            </button>
            <button className="chip" data-chip="Wool">
              Wool
            </button>
            <button className="chip" data-chip="Silk">
              Silk
            </button>
            <button className="chip" data-chip="Tribal">
              {"Tribal & Kazak"}
            </button>
            <button className="chip" data-chip="Runners">
              Runners
            </button>
            <button className="chip" data-chip="Large">
              Large (8×10+)
            </button>
            <button className="chip" data-chip="Small">
              Small
            </button>
          </div>
          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <label className="srch">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
              </svg>
              <input id="q" placeholder="Search rugs" aria-label="Search rugs" />
            </label>
            <button className="chip3d" data-go3d="">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M3 7l9-4 9 4v10l-9 4-9-4z" />
                <path d="M3 7l9 4 9-4M12 11v10" />
              </svg>
              <span>View in 3D</span>
            </button>
          </div>
        </div>
        <div id="grid">
          {rugs.map((r, i) => (
            <RugCard
              key={r.slug}
              rug={r}
              maxLength={maxLength}
              delay={Math.min(i * 0.04, 0.6)}
              badge={r.collection === "New Arrivals" ? "New" : ""}
            />
          ))}
        </div>
        {rugs.some((r) => r.samplePicture) && (
          <p style={{ fontSize: "13px", color: "var(--mute)", margin: "50px 0 0" }}>
            These rug pictures are illustrations, to be replaced with photographs of the real rugs.
          </p>
        )}
      </div>
      <div className="sec" />
    </section>
  );
}
