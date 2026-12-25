import type { SiteProps } from "./props";

export default function Header({ page }: SiteProps) {
  const on = (p: string) => (page === p || (page === "rug" && p === "rugs") ? "on" : undefined);
  return (
    <>
      <header id="hdr" className="solid">
        <div className="hin">
          <a className="logo" href="/" data-r="home" aria-label="Tribal Rugs Gallery, home">
            <span className="lgbox">
              <img className="lg lgr" id="navlogo" src="/images/logo.webp" width="360" height="240" alt="" decoding="sync" />
              <small>Tribal Rugs Gallery</small>
            </span>
          </a>
          <nav id="nav" aria-label="Main">
            <a className={on("home")} href="/" data-r="home">
              Home
            </a>
            <a className={on("story")} href="/our-story" data-r="story">
              Our Story
            </a>
            <a className={on("rugs")} href="/our-rugs" data-r="rugs">
              Our Rugs
            </a>
            <a className={on("jewelry")} href="/jewelry" data-r="jewelry">
              Jewelry
            </a>
            <a className={on("cleaning")} href="/rug-cleaning-repair" data-r="cleaning">
              {"Rug Cleaning & Repair"}
            </a>
            <a className={on("contact")} href="/contact" data-r="contact">
              Contact Us
            </a>
          </nav>
          <div className="hcta">
            <button className="chip3d" data-go3d="">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M3 7l9-4 9 4v10l-9 4-9-4z" />
                <path d="M3 7l9 4 9-4M12 11v10" />
              </svg>
              <span>3D Showroom</span>
            </button>
            <button id="burger" aria-label="Menu">
              <i />
              <i />
              <i />
            </button>
          </div>
        </div>
      </header>
      <div id="mnav">
        <a className={on("home")} href="/" data-r="home">
          Home
        </a>
        <a className={on("story")} href="/our-story" data-r="story">
          Our Story
        </a>
        <a className={on("rugs")} href="/our-rugs" data-r="rugs">
          Our Rugs
        </a>
        <a className={on("jewelry")} href="/jewelry" data-r="jewelry">
          Jewelry
        </a>
        <a className={on("cleaning")} href="/rug-cleaning-repair" data-r="cleaning">
          {"Rug Cleaning & Repair"}
        </a>
        <a className={on("contact")} href="/contact" data-r="contact">
          Contact Us
        </a>
        <a data-go3d="">3D Showroom →</a>
      </div>
    </>
  );
}
