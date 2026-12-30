export default function Overlay() {
  return (
    <>
      <div id="wipe" />
      <div id="mbar" aria-label="Quick actions">
        <button data-go3d="">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M3 7l9-4 9 4v10l-9 4-9-4z" />
            <path d="M3 7l9 4 9-4M12 11v10" />
          </svg>
          3D Showroom
        </button>
        <button data-viz="-1">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          View in Your Room
        </button>
      </div>
      <div id="toast" />
    </>
  );
}
