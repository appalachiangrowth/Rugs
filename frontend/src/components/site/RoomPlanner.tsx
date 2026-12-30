export default function RoomPlanner() {
  return (
    <div id="viz" hidden>
      <aside className="vside">
        <div className="vhd">
          <div>
            <div className="eyebrow">Room Visualizer</div>
            <h3 id="vrn">—</h3>
            <p id="vrs">—</p>
          </div>
          <button className="vx" id="vx" aria-label="Close">
            ✕
          </button>
        </div>
        <label className="srch" style={{ margin: "0 20px 10px" }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <input id="vq" placeholder="Search rugs" aria-label="Search rugs" />
        </label>
        <div className="vlist" id="vlist" />
      </aside>
      <main className="vmain">
        <div className="vtop">
          <button className="vhome" id="vhome" aria-label="Back to home">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
            <span>Back to Home</span>
          </button>
          <div className="vtabs" id="vtabs" />
        </div>
        <div className="vstage" id="vstage">
          <canvas id="vc" />
          <canvas id="vpt" hidden />
          <canvas id="vplan" hidden />
          <div id="vphoto" hidden>
            <img id="vpimg" alt="Your room" />
            <div id="vprug">
              <img id="vprugi" alt="" />
            </div>
          </div>
          <div className="vcustom" id="vcustom" hidden />
          <div className="vdrop" id="vdrop" hidden>
            <label className="vcard2" style={{ cursor: "pointer", textAlign: "center" }}>
              <svg
                width="46"
                height="46"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                style={{ color: "var(--euc)" }}
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <circle cx="9" cy="10" r="2" />
                <path d="m21 16-5-5-8 8" />
              </svg>
              <h3>Upload a Photo of Your Room</h3>
              <p>For best results, stand back and include plenty of floor. Your photo stays on your device.</p>
              <span className="btn pri" style={{ justifyContent: "center" }}>
                Choose Photo
              </span>
              <input id="vfile" type="file" accept="image/*" hidden />
            </label>
          </div>
          <div className="vbadge" id="vbadge" hidden>
            <i />
            <span id="vbt">Setting up your room…</span>
          </div>
          <div className="vtools" id="vtools">
            <button id="trot" title="Rotate 90°">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M20 11a8 8 0 1 0-2.3 5.7" />
                <path d="M20 4v7h-7" />
              </svg>{" "}
              Rotate{" "}
            </button>
            <button id="tcen" title="Center">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
              </svg>{" "}
              Center{" "}
            </button>
            <button id="tplan" title="Top view" hidden>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="3" y="3" width="18" height="18" />
                <rect x="7" y="8" width="10" height="8" />
              </svg>{" "}
              Top View{" "}
            </button>
            <button id="tedit" title="Edit room" hidden>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 20h4L19 9l-4-4L4 16z" />
              </svg>{" "}
              Room Size{" "}
            </button>
            <button id="tsize" title="Rug size">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 20V4M4 20h16M4 4l3 3M4 4 1 7M20 20l-3-3M20 20l-3 3" />
              </svg>{" "}
              Rug Size{" "}
            </button>
            <button id="tsnap" title="Save image">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 3v12M7 10l5 5 5-5M4 21h16" />
              </svg>
              Save
            </button>
          </div>
          <div className="vsl" id="vsl" hidden>
            <label>
              {" "}
              Floor Angle
              <input type="range" id="ptilt" min="40" max="82" defaultValue="64" />
            </label>
            <label>
              Size
              <input type="range" id="psize" min="20" max="160" defaultValue="70" />
            </label>
            <label>
              {" "}
              Rotate
              <input type="range" id="prot" min="-90" max="90" defaultValue="0" />
            </label>
          </div>
          <div className="vsize" id="vsize" hidden>
            <div className="vsr">
              <b>Rug Size</b>
              <label>
                Width
                <input id="rw" type="number" inputMode="decimal" step="0.5" min="1.5" max="30" />
              </label>
              <span>×</span>
              <label>
                Length
                <input id="rl" type="number" inputMode="decimal" step="0.5" min="2" max="40" />
              </label>
              <span>ft</span>
            </div>
            <div className="vsq" id="rq">
              <button data-q="4x6">4 × 6</button>
              <button data-q="5x8">5 × 8</button>
              <button data-q="6x9">6 × 9</button>
              <button data-q="8x10">8 × 10</button>
              <button data-q="9x12">9 × 12</button>
              <button data-q="10x14">10 × 14</button>
              <button data-q="2.5x8">2.5 × 8</button>
              <button data-q="3x10">3 × 10</button>
              <button data-q="3x12">3 × 12</button>
              <button data-q="own">Actual Size</button>
            </div>
          </div>
          <div className="vview" data-views="" hidden />
          <div className="vfit" id="vfit" />
          <div className="vhint" id="vhint">
            Drag the rug to move it
          </div>
        </div>
      </main>
    </div>
  );
}
