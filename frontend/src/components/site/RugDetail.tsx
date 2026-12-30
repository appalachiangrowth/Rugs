import type { SiteProps } from "./props";

export default function RugDetail({ page }: SiteProps) {
  return (
    <section hidden={page !== "rug"} className="page" data-page="rug">
      <div className="wrap" id="rp" style={{ paddingTop: "calc(var(--hh) + 30px)" }} />
      <div className="wrap sec" style={{ paddingTop: "70px" }}>
        <div className="shead2">
          <div>
            <div className="eyebrow">You May Also Like</div>
            <h2 id="rpmoreh">More from This Collection</h2>
          </div>
          <a className="link" data-r="rugs">
            Shop All Rugs →
          </a>
        </div>
        <div id="rpmore" className="rpmore" />
      </div>
    </section>
  );
}
