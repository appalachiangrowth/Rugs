import type { SiteProps } from "./props";

export default function Showroom({ settings }: SiteProps) {
  return (
    <div id="sr" hidden>
      <div id="srv">
        <div id="world" />
      </div>
      <div id="srtop">
        <a className="logo" id="srhome">
          <span className="lgbox">
            <span className="lg lgg" role="img" aria-label="Tribal Rugs Gallery" />
            <span className="lg lgw" aria-hidden="true" />
            <b className="lgn">Tribal Rugs Gallery</b>
            <small>{`${settings.city} · ${settings.state}`}</small>
          </span>
        </a>
        <div id="tabs">
          <i id="tabi" />
        </div>
        <button className="srbtn" id="srx">
          Exit ✕
        </button>
      </div>
      <div id="srbot">
        <div id="prog">
          <i id="progi" />
        </div>
        <div id="hint">Scroll or swipe to move · Drag to look around · Tap a rug for details</div>
      </div>
      <aside id="srp" />
      <div id="srload">
        <div>
          <div className="sll">
            <span className="lg lgg" role="img" aria-label="Tribal Rugs Gallery" />
          </div>
          <b className="lgn">Tribal Rugs Gallery</b>
          <small>{`${settings.city} · ${settings.state}`}</small>
          <div className="slbar">
            <i id="slbi" />
          </div>
          <span id="srlp">Loading the 3D showroom…</span>
        </div>
      </div>
    </div>
  );
}
