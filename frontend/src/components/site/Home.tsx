import type { SiteProps } from "./props";
import RugCard from "./RugCard";

const Icon = ({ children }: { children: React.ReactNode }) => (
  <svg
    className="ic"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const COLLECTIONS = [
  {
    key: "New Arrivals",
    name: "New Arrivals",
    color: "#b88b42",
    icon: (
      <path d="M11.500 4l2.300 6.200 6.200 2.300-6.200 2.300-2.300 6.200-2.300-6.200L3 12.500l6.200-2.300zM19.500 2.500v5M17 5h5M4.500 17.500v4M2.500 19.500h4" />
    ),
  },
  {
    key: "Wool",
    name: "Wool Rugs",
    color: "#a46b48",
    icon: (
      <path d="M12 3l9.500 4.700L12 12.400 2.500 7.700zM2.500 12.300L12 17l9.500-4.700M2.500 16.900l9.500 4.700 9.500-4.700" />
    ),
  },
  {
    key: "Silk",
    name: "Silk Rugs",
    color: "#537c78",
    icon: <path d="M20.200 12.200a6 6 0 0 0-8.500-8.500L5 10.500V19h8.500zM16 8L2 22M17.500 15H9" />,
  },
  { key: "Tribal", name: "Tribal & Kazak", color: "#862f3b", icon: <path d="M12 2.500l9.500 9.500-9.500 9.500L2.500 12z" /> },
  { key: "Runners", name: "Runners", color: "#304b68", icon: <rect x="7" y="2.500" width="10" height="19" rx="1.500" /> },
];

export default function Home({ settings, images, mapsUrl, telUrl, featured, maxLength, page }: SiteProps) {
  return (
    <section hidden={page !== "home"} className="page" data-page="home" id="p-home">
      <div className="heroU">
        <div className="hero2" id="hero">
          <img
            src={images.homeHero.url}
            width={images.homeHero.width}
            height={images.homeHero.height}
            alt="Tribal Rugs Gallery: a man in a light blue shirt sitting on a red handmade rug, flying above the clouds"
            fetchPriority="high"
          />
          <div className="acts hon">
            <button className="btn pri" data-go3d="">
              {"Enter the 3D Showroom "}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
            <button className="btn light" data-viz="-1">
              View a Rug in Your Room
            </button>
          </div>
        </div>
        <div className="hcopy wrap">
          <div className="hart">
            <div className="hartk">Tribal Rugs Gallery</div>
            <h1>
              {"The Art of "}
              <br />
              Handmade Rugs
            </h1>
            <p>Discover an exceptional collection of handcrafted rugs, rich in heritage, artistry, and timeless beauty.</p>
            <a className="hartb" href="/our-rugs" data-r="rugs">
              Explore Our Collection
            </a>
          </div>
          <ul className="hf3">
            <li>
              <Icon>
                <rect x="5.300" y="5.300" width="13.400" height="13.400" rx="2" transform="rotate(45 12 12)" />
              </Icon>
              <b>Authentic Handmade Rugs</b>
              <span>Timeless craftsmanship</span>
            </li>
            <li>
              <Icon>
                <path d="M10.500 5c.7 4.600 2.900 6.800 7.500 7.500-4.600.7-6.800 2.900-7.500 7.500-.7-4.600-2.900-6.800-7.500-7.500 4.600-.7 6.800-2.900 7.500-7.500z" />
                <circle cx="18.800" cy="5" r="1.900" />
              </Icon>
              <b>Professional Rug Care</b>
              <span>{"Cleaning, repair & restoration"}</span>
            </li>
            <li>
              <Icon>
                <path d="M12 21.500s7.500-6.600 7.500-12A7.500 7.500 0 0 0 4.500 9.500c0 5.400 7.500 12 7.500 12z" />
                <circle cx="12" cy="9.500" r="2.600" />
              </Icon>
              <b>{settings.streetShort}</b>
              <span>Visit our gallery</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="mq" aria-hidden="true">
        <section className="mqi">
          <div>
            <span>Hand‑Knotted</span>
            <span>Hand‑Spun Wool</span>
            <span>Natural Dyes</span>
            <span>One of a Kind</span>
            <span>Rug Cleaning</span>
            <span>Expert Repair</span>
            <span>{"Pick‑Up & Delivery"}</span>
            <span>Roanoke, Virginia</span>
            <span>Hand‑Knotted</span>
            <span>Hand‑Spun Wool</span>
            <span>Natural Dyes</span>
            <span>One of a Kind</span>
            <span>Rug Cleaning</span>
            <span>Expert Repair</span>
            <span>{"Pick‑Up & Delivery"}</span>
            <span>Roanoke, Virginia</span>
          </div>
        </section>
      </div>
      <section className="clx" aria-labelledby="clxh">
        <div className="clxp">
          <img
            src="/images/two-women-weaving-a-rug-on-a-loom.webp"
            width="1536"
            height="1024"
            loading="lazy"
            alt="Two women weaving a red, navy, and ivory rug by hand on a wooden loom"
          />
        </div>
        <h2 id="clxh">Explore Our Rug Collections</h2>
        <div className="clxk">Tribal Rugs Gallery</div>
        <div className="clxg" id="colls">
          {COLLECTIONS.map((c) => (
            <button key={c.key} data-f={c.key} style={{ "--ic": c.color } as React.CSSProperties}>
              <Icon>{c.icon}</Icon>
              <b>{c.name}</b>
              <span>
                {"Explore "}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M4 12h15M13 6l6 6-6 6" />
                </svg>
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="wm" aria-label="Welcome to Tribal Rugs Gallery">
        <div className="wmh rv">
          <div className="orn" aria-hidden="true">
            <span />
            <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 4 36 20 20 36 4 20Z" />
              <path d="M20 13l7 7-7 7-7-7Z" fill="currentColor" stroke="none" />
            </svg>
            <span />
          </div>
          <div className="wme">Welcome to Tribal Rugs Gallery</div>
          <h2>
            {"Roanoke’s Family‑Owned Rug Gallery "}
            <em>Since 2017</em>
          </h2>
          <p>Handmade rugs, hand‑selected by our family for homes across central Virginia.</p>
        </div>
        <div className="mrbc rv">
          <img
            src="/images/handmade-rug-hanging-on-a-gallery-wall.webp"
            width="1600"
            height="800"
            loading="lazy"
            alt="Handmade red and navy rug hanging on a sunlit wall, beside folded rugs on a wooden bench"
          />
        </div>
        <div className="wmb">
          <div className="wml rv">
            <h3>
              {"Months to Weave. "}
              <em>Made to Last.</em>
            </h3>
            <p>Our rugs are handcrafted by skilled artisans whose families have been weaving for generations.</p>
            <div className="wmf">
              <button className="btn pri" data-r="story">
                {"Read Our Story "}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
              <span>The Hassanzada Family</span>
            </div>
          </div>
          <div className="wmr rv d1">
            <ul>
              <li>
                <i>
                  <svg
                    viewBox="0 0 32 32"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 14 18 27M9 9.500 22.500 23M14 5 27 18M19 5.500 27.500 14M5 19.500 12.500 27M27 14 14 27M22.500 9 9 22.500M18 5 5 18M27 19.500 19.500 27M13 5.500 5 13.500" />
                  </svg>
                </i>
                <div>
                  <b>Handwoven Quality</b>
                  <span>Every knot is tied by hand.</span>
                </div>
              </li>
              <li>
                <i>
                  <svg
                    viewBox="0 0 32 32"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="16" cy="11" r="4" />
                    <path d="M9 25c0-4.500 3-7 7-7s7 2.500 7 7z" />
                    <path d="M9.500 8.200a3.200 3.200 0 1 0 0 6M22.500 8.200a3.200 3.200 0 1 1 0 6M7.500 17.500C4.500 18 3 20 3 23h3M24.500 17.500c3 .5 4.500 2.500 4.500 5.500h-3" />
                  </svg>
                </i>
                <div>
                  <b>Family‑Selected</b>
                  <span>We personally choose every rug.</span>
                </div>
              </li>
              <li>
                <i>
                  <svg
                    viewBox="0 0 32 32"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M16 4 26 7.500v8c0 6-4 10.300-10 12.500C10 25.800 6 21.500 6 15.500v-8z" />
                    <path d="m11.500 16 3.200 3.200 6-6.200" />
                  </svg>
                </i>
                <div>
                  <b>Expert Rug Care</b>
                  <span>Professional cleaning and repair in our own workshop.</span>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>
      <div className="sec ftd" style={{ paddingTop: "0" }}>
        <div className="wrap shead">
          <div>
            <div className="eyebrow rv">In the Gallery Now</div>
            <h2 className="hl">Featured Handmade Rugs</h2>
          </div>
          <a className="link rv d2" data-r="rugs">
            Shop All Rugs →
          </a>
        </div>
        <div className="feat" id="feat">
          {featured.map((r) => (
            <RugCard key={r.slug} rug={r} maxLength={maxLength} badge={r.collection === "New Arrivals" ? "New" : ""} />
          ))}
        </div>
      </div>
      <div className="wkh rv">
        <div className="orn" aria-hidden="true">
          <span />
          <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 4 36 20 20 36 4 20Z" />
            <path d="M20 13l7 7-7 7-7-7Z" fill="currentColor" stroke="none" />
          </svg>
          <span />
        </div>
        <h2>
          {"Explore Our "}
          <em>Virtual Showroom</em>
        </h2>
      </div>
      <section className="sr-band w3" aria-label="Virtual showroom">
        <img
          className="w3b"
          src="/images/a-sunlit-gallery-with-a-large-navy-red-and-ivory-rug.webp"
          width="1672"
          height="941"
          loading="lazy"
          alt="A sunlit gallery with a large navy, red and ivory rug hanging on the left and a green plant on the right"
        />
        <div className="w3t">
          <span className="w3k" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
              <path d="M3 7l9-4 9 4v10l-9 4-9-4z" />
              <path d="M3 7l9 4 9-4M12 11v10" />
            </svg>
          </span>
          <p>
            {"Browse our rugs in an "}
            <em>immersive 3D showroom.</em>
          </p>
          <button className="w3go" data-go3d="">
            {"Enter the Showroom "}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 12h18M15 6l6 6-6 6" />
            </svg>
          </button>
          <div className="srneed">
            The 3D showroom isn’t supported in this browser. Please try the latest version of Chrome, Edge, or Safari.
          </div>
        </div>
      </section>
      <div className="rmw">
        <div className="wkh rmh rv">
          <div className="orn" aria-hidden="true">
            <span />
            <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 4 36 20 20 36 4 20Z" />
              <path d="M20 13l7 7-7 7-7-7Z" fill="currentColor" stroke="none" />
            </svg>
            <span />
          </div>
          <div className="wme">Room Visualizer</div>
          <h2>
            {"Visualize a Rug "}
            <em>in Your Home</em>
          </h2>
        </div>
        <div className="rmb">
          <div className="rb-stage rv">
            <img className="rbposter" alt="" src="/images/room-living-b.webp" />
            <canvas id="rbc" width="1000" height="625" />
            <div className="rb-tag">
              <i />
              <span id="rbt">
                {"Living Room · "}
                <b>Ivory Heriz</b>
                {" · 8 × 10 ft"}
              </span>
            </div>
          </div>
          <div className="rmt">
            <p className="rv">
              Choose a styled room, or enter your room’s dimensions and we’ll create it for you. Every rug appears at its actual
              size, so you can move it, rotate it, or try a different one.
            </p>
            <div className="rthumbs rv d2" id="rthumbs" />
            <button className="btn pri rv d3" data-viz="-1">
              {"Try the Room Visualizer "}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </div>
        </div>
      </div>
      <section className="sec wrap" style={{ paddingTop: "0" }}>
        <div className="cgw">
          <div className="cgh">
            <div className="cgo" aria-hidden="true">
              <i />
              <svg viewBox="0 0 48 32" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 8h26a4 4 0 0 1 4 4v8H20" />
                <circle cx="12" cy="16" r="8" />
                <path d="M12 12a4 4 0 1 0 4 4c0-1.300-1-2.300-2.200-2.300" />
                <path d="M12 24h30v-4" />
              </svg>
              <i />
            </div>
            <h2 className="hl">
              {"Rug "}
              <em>Cleaning</em>
              {" & Repair"}
            </h2>
            <p>Restore the beauty of your rugs with professional care.</p>
          </div>
          <div className="cgg">
            <a className="cgi" data-r="contact" tabIndex={0} role="link">
              <span className="cgp">
                <span className="cgim cg0" />
                <i>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M15 3l-4 11M8 14h7l3 6H5z" />
                    <path d="M8 17v3M11.500 17v3M15 17v3" />
                  </svg>
                </i>
              </span>
              <b>Deep Cleaning</b>
              <small>Removes dirt and allergens</small>
            </a>
            <a className="cgi" data-r="contact" tabIndex={0} role="link">
              <span className="cgp">
                <span className="cgim cg1" />
                <i>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 3s6.500 7 6.500 11.200a6.500 6.500 0 0 1-13 0C5.500 10 12 3 12 3z" />
                  </svg>
                </i>
              </span>
              <b>Professional Wash</b>
              <small>For a fresh, clean rug</small>
            </a>
            <a className="cgi" data-r="contact" tabIndex={0} role="link">
              <span className="cgp">
                <span className="cgim cg2" />
                <i>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 4L9 15M20 4c-1 3-3 5-5 6M9 15c-2 0-5 1-5 5 4 0 5-3 5-5z" />
                  </svg>
                </i>
              </span>
              <b>Rug Repair</b>
              <small>Fixes tears and damage</small>
            </a>
            <a className="cgi" data-r="contact" tabIndex={0} role="link">
              <span className="cgp">
                <span className="cgim cg3" />
                <i>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M4 12a8 8 0 1 1 2.500 5.800M4 19v-4.500h4.500" />
                    <path d="M12 8v4l3 2" />
                  </svg>
                </i>
              </span>
              <b>Restoration</b>
              <small>Brings back its original charm</small>
            </a>
            <a className="cgi" data-r="contact" tabIndex={0} role="link">
              <span className="cgp">
                <span className="cgim cg4" />
                <i>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M4 5h16v6H4zM6 11v8M10 11v8M14 11v8M18 11v8" />
                  </svg>
                </i>
              </span>
              <b>Fringe Repair</b>
              <small>Restores worn fringe</small>
            </a>
            <a className="cgi" data-r="contact" tabIndex={0} role="link">
              <span className="cgp">
                <span className="cgim cg5" />
                <i>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M11 4l1.800 5.200L18 11l-5.200 1.800L11 18l-1.800-5.200L4 11l5.200-1.800zM18.5 15.500v5M16 18h5" />
                  </svg>
                </i>
              </span>
              <b>Stain Removal</b>
              <small>Lifts tough stains</small>
            </a>
            <a className="cgi" data-r="contact" tabIndex={0} role="link">
              <span className="cgp">
                <span className="cgim cg6" />
                <i>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 3l7.500 3v5.500c0 4.700-3.200 8-7.500 9.500-4.300-1.500-7.500-4.800-7.500-9.500V6z" />
                    <path d="M9 12l2.200 2.200L15.200 10" />
                  </svg>
                </i>
              </span>
              <b>Edge Binding</b>
              <small>Reinforces worn edges</small>
            </a>
            <a className="cgi" data-r="contact" tabIndex={0} role="link">
              <span className="cgp">
                <span className="cgim cg7" />
                <i>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M3 7h18v10H3zM6 10h12v4H6z" />
                  </svg>
                </i>
              </span>
              <b>Area Rug Cleaning</b>
              <small>For every type of rug</small>
            </a>
            <a className="cgi" data-r="contact" tabIndex={0} role="link">
              <span className="cgp">
                <span className="cgim cg8" />
                <i>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2.200-.6-1.500.3-2.800 2-2.800H18c1.800 0 3-1.200 3-3.500C21 7 17 3 12 3z" />
                    <circle cx="8" cy="11" r=".8" />
                    <circle cx="11.500" cy="7.500" r=".8" />
                    <circle cx="16" cy="9" r=".8" />
                  </svg>
                </i>
              </span>
              <b>Color Restoration</b>
              <small>Revives faded colors</small>
            </a>
            <a className="cgi" data-r="contact" tabIndex={0} role="link">
              <span className="cgp">
                <span className="cgim cg9" />
                <i>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M7 4h10l4 5.500L12 21 3 9.500zM3 9.500h18M9 9.500L12 21l3-11.500" />
                  </svg>
                </i>
              </span>
              <b>Premium Care</b>
              <small>For your most valued rugs</small>
            </a>
          </div>
          <div className="cgb">
            <i />
            <button className="btn pri" data-r="contact">
              {"Schedule Service "}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
            <i />
          </div>
        </div>
        <div className="svbar rv">
          <div className="svic">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" />
              <circle cx="7" cy="17.5" r="1.8" />
              <circle cx="17" cy="17.5" r="1.8" />
            </svg>
          </div>
          <div className="svt">
            <b>{"Pick‑Up & Delivery"}</b>
            <span>We’ll pick up your rug and deliver it back when it’s ready.</span>
          </div>
          <button className="btn pri" data-act="pickup">
            {"Schedule a Pick‑Up "}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </section>
      <section className="rvw" aria-label="Customer reviews">
        <div className="wkh rv">
          <div className="orn" aria-hidden="true">
            <span />
            <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 4 36 20 20 36 4 20Z" />
              <path d="M20 13l7 7-7 7-7-7Z" fill="currentColor" stroke="none" />
            </svg>
            <span />
          </div>
          <div className="wme">What Our Customers Say</div>
          <h2>
            {"Customer "}
            <em>Testimonials</em>
          </h2>
        </div>
        <div className="rvg">
          <article className="rvb">
            <div className="rvs" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
            </div>
            <p>Your customer’s review will appear here.</p>
            <footer>
              <i aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <circle cx="12" cy="8.5" r="3.700" />
                  <path d="M4.500 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6" />
                </svg>
              </i>
              <div>
                <b>Customer Name</b>
                <span>Google Review</span>
              </div>
            </footer>
          </article>
          <article className="rvb">
            <div className="rvs" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
            </div>
            <p>Your customer’s review will appear here.</p>
            <footer>
              <i aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <circle cx="12" cy="8.5" r="3.700" />
                  <path d="M4.500 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6" />
                </svg>
              </i>
              <div>
                <b>Customer Name</b>
                <span>Facebook Review</span>
              </div>
            </footer>
          </article>
          <article className="rvb">
            <div className="rvs" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
            </div>
            <p>Your customer’s review will appear here.</p>
            <footer>
              <i aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <circle cx="12" cy="8.5" r="3.700" />
                  <path d="M4.500 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6" />
                </svg>
              </i>
              <div>
                <b>Customer Name</b>
                <span>Yelp Review</span>
              </div>
            </footer>
          </article>
          <article className="rvb">
            <div className="rvs" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
                <path d="M12 3.5l2.6 5.4 5.900.8-4.3 4.1 1 5.800L12 16.800l-5.2 2.8 1-5.800L3.5 9.700l5.9-.800z" />
              </svg>
            </div>
            <p>Your customer’s review will appear here.</p>
            <footer>
              <i aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <circle cx="12" cy="8.5" r="3.700" />
                  <path d="M4.500 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6" />
                </svg>
              </i>
              <div>
                <b>Customer Name</b>
                <span>Google Review</span>
              </div>
            </footer>
          </article>
        </div>
      </section>
      <section className="vst" aria-label="Visit our gallery">
        <div className="wkh rv">
          <div className="orn" aria-hidden="true">
            <span />
            <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 4 36 20 20 36 4 20Z" />
              <path d="M20 13l7 7-7 7-7-7Z" fill="currentColor" stroke="none" />
            </svg>
            <span />
          </div>
          <div className="wme">Visit Our Gallery</div>
          <h2>
            {"Experience Our Rugs "}
            <em>in Person</em>
          </h2>
        </div>
        <div className="vsw">
          <div className="vsp rv">
            <img
              id="vsimg"
              alt="Inside Tribal Rugs Gallery in Roanoke: handmade rugs hanging on the walls"
              width="1400"
              height="499"
            />
          </div>
          <div className="vsc rv d1">
            <div className="vsinfo">
              <ul>
                <li>
                  <i>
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
                  </i>
                  <div>
                    <small>Address</small>
                    <b>
                      {settings.addressLine1}
                      <br />
                      {settings.addressLine2}
                    </b>
                  </div>
                </li>
                <li>
                  <i>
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
                  </i>
                  <div>
                    <small>Phone</small>
                    <b>
                      <a href={telUrl}>{settings.phone}</a>
                    </b>
                  </div>
                </li>
                <li>
                  <i>
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="8.5" />
                      <path d="M12 7v5l3.500 2" />
                    </svg>
                  </i>
                  <div>
                    <small>Hours</small>
                    <b>{settings.hours}</b>
                  </div>
                </li>
              </ul>
              <a className="btn pri" href={mapsUrl} target="_blank" rel="noopener">
                {"Get Directions "}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
            <div className="vsr2">
              <div className="wme">Need Your Rug Cleaned?</div>
              <h3>
                {"Convenient "}
                <em>{"Pick‑Up & Delivery"}</em>
              </h3>
              <ol>
                <li>
                  <b>1</b>
                  <span>Tell us about your rug</span>
                </li>
                <li>
                  <b>2</b>
                  <span>We pick it up</span>
                </li>
                <li>
                  <b>3</b>
                  <span>We deliver it back when it’s ready</span>
                </li>
              </ol>
              <button className="btn gld" data-act="pickup">
                {"Schedule a Pick‑Up "}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </section>
    </section>
  );
}
