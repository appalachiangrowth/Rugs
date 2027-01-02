import type { SiteProps } from "./props";

export default function Footer({ settings, mapsUrl, telUrl }: SiteProps) {
  return (
    <footer className="fx">
      <div className="fxb" aria-hidden="true" />
      <div className="fxi">
        <div className="fxh">
          <a className="logo" href="/" data-r="home">
            <span className="lgbox">
              <span className="lg lgg" role="img" aria-label="Tribal Rugs Gallery" />
              <span className="lg lgw" aria-hidden="true" />
              <b className="lgn">Tribal Rugs Gallery</b>
              <small>{`${settings.city} · ${settings.state}`}</small>
            </span>
          </a>
          <p>
            {"Handmade rugs, "}
            <em>hand‑selected by our family.</em>
          </p>
          <div className="fxs">
            <a
              className="fxo"
              href={settings.facebookUrl || "#"}
              target="_blank"
              rel="noopener"
              aria-label="Tribal Rugs Gallery on Facebook"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M14 8.5h2.500V5H14c-2.200 0-3.700 1.500-3.700 3.700V11H8v3.500h2.300V21h3.500v-6.500h2.500l.6-3.500h-3.100V9.200c0-.4.200-.7.200-.7z" />
              </svg>
            </a>
            <a
              className="fxo"
              href={settings.instagramUrl || "#"}
              target="_blank"
              rel="noopener"
              aria-label="Tribal Rugs Gallery on Instagram"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="4" y="4" width="16" height="16" rx="4.500" />
                <circle cx="12" cy="12" r="3.700" />
                <circle cx="16.600" cy="7.400" r=".6" fill="currentColor" />
              </svg>
            </a>
            <a className="fxo" href={telUrl} aria-label="Call the gallery">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1.500 1.500 0 0 1-1.500 1.500C11 20.500 3.500 13 3.500 5.500A1.500 1.500 0 0 1 5 4z" />
              </svg>
            </a>
          </div>
        </div>
        <div className="fxd" aria-hidden="true">
          <i />
          <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 4 36 20 20 36 4 20Z" />
            <path d="M20 13l7 7-7 7-7-7Z" fill="currentColor" stroke="none" />
          </svg>
          <i />
        </div>
        <div className="fxg">
          <div>
            <h4>Explore</h4>
            <a href="/" data-r="home">
              Home
            </a>
            <a href="/our-story" data-r="story">
              Our Story
            </a>
            <a href="/our-rugs" data-r="rugs">
              Our Rugs
            </a>
            <a href="/jewelry" data-r="jewelry">
              Jewelry
            </a>
            <a href="/rug-cleaning-repair" data-r="cleaning">
              {"Rug Cleaning & Repair"}
            </a>
            <a href="/contact" data-r="contact">
              Contact Us
            </a>
          </div>
          <div>
            <h4>Collections</h4>
            <a data-f="New Arrivals">New Arrivals</a>
            <a data-f="Wool">Wool Rugs</a>
            <a data-f="Silk">Silk Rugs</a>
            <a data-f="Tribal">{"Tribal & Kazak"}</a>
            <a data-f="Runners">Runners</a>
          </div>
          <div>
            <h4>Experience</h4>
            <a data-go3d="">3D Showroom</a>
            <a data-viz="-1">Room Visualizer</a>
            <a href="/rug-cleaning-repair" data-act="pickup">
              Schedule a Pick‑Up
            </a>
          </div>
          <div className="fxv">
            <h4>Visit Us</h4>
            <a href={mapsUrl} target="_blank" rel="noopener">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 21s7-6.3 7-11.5A7 7 0 0 0 5 9.500C5 14.7 12 21 12 21z" />
                <circle cx="12" cy="9.500" r="2.500" />
              </svg>
              <span>
                {settings.addressLine1}
                <br />
                {settings.addressLine2}
              </span>
            </a>
            <a href={telUrl}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1.500 1.500 0 0 1-1.500 1.500C11 20.500 3.500 13 3.500 5.500A1.500 1.500 0 0 1 5 4z" />
              </svg>
              <span>{settings.phone}</span>
            </a>
          </div>
        </div>
        <nav className="fxl" aria-label="More links">
          <a href="/privacy-policy">Privacy Policy</a>
          <a href="/terms-of-service">Terms of Service</a>
          <a href="/admin" rel="nofollow">
            Admin
          </a>
        </nav>
        <div className="fxt">
          <span>{`© Tribal Rugs Gallery · ${settings.city}, ${settings.state}`}</span>
          <a href="https://appalachiangrowthsolutions.com" target="_blank" rel="noopener">
            Appalachian Growth Solutions
          </a>
          <button type="button" id="fxup">
            {"Back to Top "}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </button>
        </div>
      </div>
    </footer>
  );
}
