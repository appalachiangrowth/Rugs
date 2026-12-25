import type { SiteProps } from "./props";
import RugCard from "./RugCard";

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
              {"Walk the 3D Showroom "}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
            <button className="btn light" data-viz="-1">
              See a rug in your room
            </button>
          </div>
        </div>
        <div className="hcopy wrap">
          <div>
            <div className="eyebrow">Family‑owned rug gallery</div>
            <h1 className="hl">
              {"Rugs woven by hand, "}
              <em>chosen</em>
              {" with care."}
            </h1>
          </div>
          <div>
            <p>
              Hand‑knotted wool and silk rugs from master weavers, plus expert cleaning and repair for the rugs you already love.
            </p>
            <div className="acts hbelow">
              <button className="btn pri" data-go3d="">
                {"Walk the 3D Showroom "}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
              <button className="btn ghost" data-viz="-1">
                See a rug in your room
              </button>
            </div>
          </div>
          <div className="hf2">
            <div>
              <b>Hand‑knotted</b>
              <span>Every rug is one of a kind</span>
            </div>
            <div>
              <b>{"Cleaning & repair"}</b>
              <span>With pick‑up and delivery</span>
            </div>
            <div>
              <b>{`${settings.streetShort}, ${settings.city}`}</b>
              <span>Visit the gallery</span>
            </div>
          </div>
        </div>
      </div>
      <div className="mq" aria-hidden="true">
        <section className="mqi">
          <div>
            <span>Hand‑knotted</span>
            <span>Hand‑spun wool</span>
            <span>Natural dyes</span>
            <span>One of a kind</span>
            <span>Rug cleaning</span>
            <span>Expert repair</span>
            <span>{"Pick‑up & delivery"}</span>
            <span>Roanoke, Virginia</span>
            <span>Hand‑knotted</span>
            <span>Hand‑spun wool</span>
            <span>Natural dyes</span>
            <span>One of a kind</span>
            <span>Rug cleaning</span>
            <span>Expert repair</span>
            <span>{"Pick‑up & delivery"}</span>
            <span>Roanoke, Virginia</span>
          </div>
        </section>
      </div>
      <section className="sbc" aria-label="Shop by collection">
        <div className="sbcc">
          <div className="sbcp">
            <img
              className="sbcb"
              src="/images/four-handmade-rugs-in-red-ivory-and-navy-standing-ag.webp"
              width="1672"
              height="941"
              loading="lazy"
              alt="Four handmade rugs in red, ivory and navy standing against a sunlit wall"
            />
          </div>
          <div className="sbct">
            <div className="sbce">
              <span>Shop by collection</span>
            </div>
            <h2>
              {"Five collections, "}
              <br />
              <em>one</em>
              {" gallery."}
            </h2>
            <button className="btn" data-f="All">
              {"View every rug "}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 12h16M14 6l6 6-6 6" />
              </svg>
            </button>
          </div>
          <div className="sbcl" id="colls">
            <button data-f="New Arrivals" aria-label="Browse New Arrivals">
              <b className="sri">
                <img src="/images/showroom-room-1.webp" width="238" height="238" alt="" />
              </b>
              <span>New Arrivals</span>
              <i className="sgo">
                {"Shop "}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M4 12h15M13 6l6 6-6 6" />
                </svg>
              </i>
            </button>
            <button data-f="Wool" aria-label="Browse Wool Rugs">
              <b className="sri">
                <img src="/images/showroom-room-2.webp" width="238" height="238" alt="" />
              </b>
              <span>Wool Rugs</span>
              <i className="sgo">
                {"Shop "}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M4 12h15M13 6l6 6-6 6" />
                </svg>
              </i>
            </button>
            <button data-f="Silk" aria-label="Browse Silk Rugs">
              <b className="sri">
                <img src="/images/showroom-room-3.webp" width="238" height="238" alt="" />
              </b>
              <span>Silk Rugs</span>
              <i className="sgo">
                {"Shop "}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M4 12h15M13 6l6 6-6 6" />
                </svg>
              </i>
            </button>
            <button data-f="Tribal" aria-label={"Browse Tribal & Kazak"}>
              <b className="sri">
                <img src="/images/showroom-room-4.webp" width="238" height="238" alt="" />
              </b>
              <span>{"Tribal & Kazak"}</span>
              <i className="sgo">
                {"Shop "}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M4 12h15M13 6l6 6-6 6" />
                </svg>
              </i>
            </button>
            <button data-f="Runners" aria-label="Browse Runners">
              <b className="sri">
                <img src="/images/showroom-room-5.webp" width="238" height="238" alt="" />
              </b>
              <span>Runners</span>
              <i className="sgo">
                {"Shop "}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M4 12h15M13 6l6 6-6 6" />
                </svg>
              </i>
            </button>
          </div>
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
            {"A family rug gallery in Roanoke, "}
            <em>since 2017.</em>
          </h2>
          <p>Handmade rugs, chosen by our family for the homes of central Virginia.</p>
        </div>
        <div className="mrbc rv">
          <img
            src="/images/corner-of-a-red-and-navy-floral-rug-on-marble-beside.webp"
            width="1622"
            height="872"
            loading="lazy"
            alt="Corner of a red and navy floral rug on marble, beside three rug pattern samples in navy, teal and red"
          />
        </div>
        <div className="wmb">
          <div className="wml rv">
            <h3>
              {"Rugs that take months to weave, and a "}
              <em>lifetime</em>
              {" to wear in."}
            </h3>
            <p>We sell handcrafted rugs from trained artisans whose families have woven for generations.</p>
            <div className="wmf">
              <button className="btn pri" data-r="story">
                {"Read our story "}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
              <span>The Hassanzada family</span>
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
                  <b>Woven by hand</b>
                  <span>Every knot tied by a weaver.</span>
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
                  <b>Chosen by family</b>
                  <span>We pick each rug ourselves.</span>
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
                  <b>Looked after for life</b>
                  <span>Cleaning and repair in our own workshop.</span>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>
      <div className="sec ftd" style={{ paddingTop: "0" }}>
        <div className="wrap shead">
          <div>
            <div className="eyebrow rv">Featured rugs</div>
            <h2 className="hl">On the gallery floor now.</h2>
          </div>
          <a className="link rv d2" data-r="rugs">
            Shop all rugs →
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
          {"Walk the Gallery "}
          <em>from home.</em>
        </h2>
      </div>
      <section className="sr-band w3" aria-label="Walk the Gallery from home: the 3D showroom">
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
            {"Explore our premium rugs in a "}
            <em>stunning 3D showroom.</em>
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
            This preview can’t run the 3D showroom. Download the page and open it in Chrome to walk through it.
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
          <div className="wme">See it in your room</div>
          <h2>
            {"Try it on your floor "}
            <em>before it’s on your floor.</em>
          </h2>
        </div>
        <div className="rmb">
          <div className="rb-stage rv">
            <img className="rbposter" alt="" src="/images/room-living-b.webp" />
            <canvas id="rbc" width="1000" height="625" />
            <div className="rb-tag">
              <i />
              <span id="rbt">
                {"Living room · "}
                <b>Ivory Heriz</b>
                {" · 8 × 10 ft"}
              </span>
            </div>
          </div>
          <div className="rmt">
            <p className="rv">
              Pick a styled room, or type in your room’s size and we’ll build it for you. The rug appears at its real size; drag
              it, turn it, swap it.
            </p>
            <div className="rthumbs rv d2" id="rthumbs" />
            <button className="btn pri rv d3" data-viz="-1">
              {"Open the room planner "}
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
            <p>Restore the beauty of your rugs with our professional care.</p>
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
              <small>Remove dirt and allergens</small>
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
              <small>Get a fresh and clean rug</small>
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
              <small>Fix tears and damage</small>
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
              <small>Bring back original charm</small>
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
              <small>Restore worn fringes</small>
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
              <small>Remove tough stains</small>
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
              <small>Strengthen the edges</small>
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
              <small>For all rug types</small>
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
              <small>Bring life back to colors</small>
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
              <small>For your valuable rugs</small>
            </a>
          </div>
          <div className="cgb">
            <i />
            <button className="btn pri" data-r="contact">
              {"Book a Service "}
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
            <b>{"Pick‑up & delivery"}</b>
            <span>We collect your rug and bring it back when it’s ready.</span>
          </div>
          <button className="btn pri" data-act="pickup">
            {"Book a pick‑up "}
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
          <div className="wme">Kind words</div>
          <h2>
            {"From our "}
            <em>customers.</em>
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
            <p>Your customer’s review will go here.</p>
            <footer>
              <i aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <circle cx="12" cy="8.5" r="3.700" />
                  <path d="M4.500 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6" />
                </svg>
              </i>
              <div>
                <b>Customer name</b>
                <span>Google review</span>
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
            <p>Your customer’s review will go here.</p>
            <footer>
              <i aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <circle cx="12" cy="8.5" r="3.700" />
                  <path d="M4.500 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6" />
                </svg>
              </i>
              <div>
                <b>Customer name</b>
                <span>Facebook review</span>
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
            <p>Your customer’s review will go here.</p>
            <footer>
              <i aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <circle cx="12" cy="8.5" r="3.700" />
                  <path d="M4.500 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6" />
                </svg>
              </i>
              <div>
                <b>Customer name</b>
                <span>Yelp review</span>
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
            <p>Your customer’s review will go here.</p>
            <footer>
              <i aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <circle cx="12" cy="8.5" r="3.700" />
                  <path d="M4.500 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6" />
                </svg>
              </i>
              <div>
                <b>Customer name</b>
                <span>Google review</span>
              </div>
            </footer>
          </article>
        </div>
      </section>
      <section className="vst" aria-label="Visit the gallery">
        <div className="wkh rv">
          <div className="orn" aria-hidden="true">
            <span />
            <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 4 36 20 20 36 4 20Z" />
              <path d="M20 13l7 7-7 7-7-7Z" fill="currentColor" stroke="none" />
            </svg>
            <span />
          </div>
          <div className="wme">Visit the gallery</div>
          <h2>
            {"Come and walk "}
            <em>on them.</em>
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
                {"Get directions "}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
            <div className="vsr2">
              <div className="wme">Need a rug cleaned?</div>
              <h3>
                {"We’ll come and "}
                <em>collect it.</em>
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
                  <span>We bring it back when it’s ready</span>
                </li>
              </ol>
              <button className="btn gld" data-act="pickup">
                {"Book a pick‑up "}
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
