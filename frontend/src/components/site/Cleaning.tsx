import type { SiteProps } from "./props";

export default function Cleaning({ settings, images, telUrl, page }: SiteProps) {
  return (
    <section hidden={page !== "cleaning"} className="page" data-page="cleaning" id="p-cleaning">
      <div className="clh">
        <picture>
          <source media="(max-width:520px)" srcSet={images.cleaningHeroPhone.url} />
          <img
            src={images.cleaningHero.url}
            width={images.cleaningHero.width}
            height={images.cleaningHero.height}
            alt="Washing a handmade rug in the workshop, with clean rugs hanging behind"
            decoding="async"
          />
        </picture>
        <div className="wrap clt">
          <div className="jwe">
            <i />
            <span>{"Rug Cleaning & Repair"}</span>
          </div>
          <h1>
            {"Bring a Tired Rug "}
            <em>Back to Life</em>
          </h1>
          <p>Professional cleaning and expert repairs that restore your rug’s beauty and help it last.</p>
          <ul>
            <li>
              <i>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M15 3l-4 9M7.500 12h8l2.500 8H5zM9 16v4M12.500 16v4" />
                </svg>
              </i>
              <span>
                Deep
                <br />
                Cleaning
              </span>
            </li>
            <li>
              <i>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 4 8.500 15.500M20 4c-.5 2.500-2 4.500-4 6M8.500 15.500c-2-.5-4.500.5-4.500 4.500 4 0 5-2.500 4.500-4.500zM5 4l5 5" />
                </svg>
              </i>
              <span>
                Expert
                <br />
                Repair
              </span>
            </li>
            <li>
              <i>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3l7.500 2.500V11c0 5-3.500 8.300-7.500 10-4-1.700-7.500-5-7.500-10V5.500zM8.500 11.500l2.500 2.500 4.500-5" />
                </svg>
              </i>
              <span>
                Long‑Lasting
                <br />
                Care
              </span>
            </li>
          </ul>
          <button className="clb" data-act="pickup">
            {"Schedule Service "}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>
      <div className="wrap cln1">
        <div className="cl2">
          <div className="cl2t">
            <div className="eyebrow rv">{"Cleaning & Repair"}</div>
            <h2 className="hl">
              {"Is Your Rug "}
              <em>Looking Worn?</em>
            </h2>
            <p className="rv d1">
              If your rug doesn’t look the way it did when you first brought it home, we can help. Our expert cleaning brings
              tired rugs back to life, and our skilled repairs help restore their original beauty. We serve homes and businesses,
              with convenient pick‑up and delivery.
            </p>
            <button className="btn pri rv d2" data-act="pickup">
              {"Schedule an Appointment "}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </div>
          <div className="cl2p clip">
            <img
              id="clrep2"
              data-k="repair2"
              src="/images/mohammad-repairing-a-rug.jpg"
              alt="Mohammad repairing a hand-knotted rug in the gallery"
            />
          </div>
        </div>
      </div>
      <div className="cln2">
        <div className="wrap">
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
                {"How Can We "}
                <em>Help</em>
                {" Your Rug?"}
              </h2>
              <p>Select a service, and we’ll add it to your pick‑up request.</p>
            </div>
            <div className="cgg">
              <button type="button" className="cgi" data-act="pickup" data-s="Deep Cleaning">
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
              </button>
              <button type="button" className="cgi" data-act="pickup" data-s="Professional Wash">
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
              </button>
              <button type="button" className="cgi" data-act="pickup" data-s="Rug Repair">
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
              </button>
              <button type="button" className="cgi" data-act="pickup" data-s="Restoration">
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
              </button>
              <button type="button" className="cgi" data-act="pickup" data-s="Fringe Repair">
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
              </button>
              <button type="button" className="cgi" data-act="pickup" data-s="Stain Removal">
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
              </button>
              <button type="button" className="cgi" data-act="pickup" data-s="Edge Binding">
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
              </button>
              <button type="button" className="cgi" data-act="pickup" data-s="Area Rug Cleaning">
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
              </button>
              <button type="button" className="cgi" data-act="pickup" data-s="Color Restoration">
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
              </button>
              <button type="button" className="cgi" data-act="pickup" data-s="Premium Care">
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
              </button>
            </div>
            <div className="cgb">
              <i />
              <button className="btn pri" data-act="pickup">
                {"Schedule Service "}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
              <i />
            </div>
          </div>
        </div>
      </div>
      <div className="wrap">
        <div className="pku" id="pickup">
          <div className="pkt">
            <div className="jwe">
              <i />
              <span>{"Pick‑Up & Delivery"}</span>
            </div>
            <h2>
              {"Schedule a "}
              <em>Pick‑Up</em>
            </h2>
            <p>
              Rugs are heavy, so let us do the lifting. Tell us about your rug and choose a day that works for you. We’ll pick it
              up from your home or business, care for it in our workshop, and deliver it back when it’s ready.
            </p>
            <ol>
              <li>
                <i>1</i>
                <div>
                  <b>Submit Your Request</b>
                  <span>It only takes a minute.</span>
                </div>
              </li>
              <li>
                <i>2</i>
                <div>
                  <b>We Pick Up Your Rug</b>
                  <span>We’ll call first to confirm a time.</span>
                </div>
              </li>
              <li>
                <i>3</i>
                <div>
                  <b>We Clean or Repair It</b>
                  <span>Then we deliver it back to you.</span>
                </div>
              </li>
            </ol>
            <div className="pkc">
              {"Prefer to talk? "}
              <a href={telUrl}>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a1.500 1.500 0 0 1-1.500 1.500A15 15 0 0 1 3.500 5.500 1.500 1.500 0 0 1 5 4z" />
                </svg>
                {settings.phone}
              </a>
              <small>{settings.hours}</small>
            </div>
          </div>
          <form className="cform pkf" id="pkf">
            <h3>Request a Pick‑Up</h3>
            <div className="r">
              <div className="fld">
                <input id="pk1" type="text" placeholder=" " required autoComplete="name" />
                <label htmlFor="pk1">Name *</label>
              </div>
              <div className="fld">
                <input
                  id="pk2"
                  type="tel"
                  placeholder=" "
                  required
                  autoComplete="tel"
                  pattern={"[0-9+\\(\\) .\\-]{7,}"}
                  title="Please enter a valid phone number."
                />
                <label htmlFor="pk2">Phone *</label>
              </div>
            </div>
            <div className="fld">
              <input id="pk3" type="text" placeholder=" " required autoComplete="street-address" />
              <label htmlFor="pk3">Pick‑Up Address *</label>
            </div>
            <div className="r">
              <div className="fld fs">
                <select id="pk4">
                  <option>Not sure, please advise</option>
                  <option>Deep Cleaning</option>
                  <option>Professional Wash</option>
                  <option>Rug Repair</option>
                  <option>Restoration</option>
                  <option>Fringe Repair</option>
                  <option>Stain Removal</option>
                  <option>Edge Binding</option>
                  <option>Area Rug Cleaning</option>
                  <option>Color Restoration</option>
                  <option>Premium Care</option>
                </select>
                <label htmlFor="pk4">Service Needed</label>
              </div>
              <div className="fld fs">
                <input id="pk5" type="date" required />
                <label htmlFor="pk5">Preferred Date * (Mon–Sat)</label>
              </div>
            </div>
            <fieldset>
              <legend>Preferred Time</legend>
              <label>
                <input type="radio" name="pkw" value="morning" defaultChecked />
                <span>Morning</span>
              </label>
              <label>
                <input type="radio" name="pkw" value="afternoon" />
                <span>Afternoon</span>
              </label>
            </fieldset>
            <div className="fld">
              <textarea id="pk6" placeholder=" " />
              <label htmlFor="pk6">Rug details (size, quantity, any damage)</label>
            </div>
            <button className="jwp">
              {"Request Pick‑Up "}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
            <p className="pkn">We’ll call to confirm your pick‑up before we come.</p>
            <p className="pkn">
              {"Before we clean your rug, please review our "}
              <a href="/rug-cleaning-waiver">Rug Cleaning Authorization &amp; Liability Waiver</a>.
            </p>
          </form>
          <div className="pkd" id="pkd" tabIndex={-1} hidden>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9.500" />
              <path d="M7.500 12.300l3 3 6-6.500" />
            </svg>
            <h3 />
            <p />
            <button className="jwp" type="button" data-act="pkagain">
              Schedule Another Pick‑Up
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
