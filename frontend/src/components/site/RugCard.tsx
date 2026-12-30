import type { Rug } from "@/lib/types";

const ft = (n: number) => String(Number(n.toFixed(1)));
export const rugSize = (r: Rug) => `${ft(r.widthFt)} × ${ft(r.lengthFt)} ft`;

const Eye = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
    <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

type Props = { rug: Rug & { index?: number }; maxLength: number; badge?: string; delay?: number };

/* One rug in a list, drawn to scale: the longest rug in the gallery sets the height */
export default function RugCard({ rug, maxLength, badge, delay }: Props) {
  const i = rug.index;
  return (
    <article className="card" style={delay === undefined ? undefined : { animationDelay: delay + "s" }} data-rp={i} tabIndex={0}>
      <div className="im">
        <span
          className={`rt rt${i} sc`}
          role="img"
          aria-label={rug.name}
          style={{
            aspectRatio: `${rug.imageWidth}/${rug.imageHeight}`,
            height: ((rug.lengthFt / maxLength) * 88).toFixed(1) + "%",
          }}
        />
        <span className="szt">{rugSize(rug)}</span>
        {badge && <span className="badge">{badge}</span>}
        <button className="eye" data-viz={i} aria-label={`View ${rug.name} in your room`} title="View in your room">
          <Eye />
        </button>
        <div className="acts">
          <button data-viz={i}>
            <Eye /> In Your Room
          </button>
          <button data-rp={i}>Details →</button>
        </div>
      </div>
      <h3>{rug.name}</h3>
      <p>{`${rugSize(rug)} · ${rug.origin}`}</p>
    </article>
  );
}
