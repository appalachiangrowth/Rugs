import type { SiteProps } from "./props";

export default function Contact({ settings, images, mapsUrl, telUrl, page }: SiteProps) {
  return (
    <section hidden={page !== "contact"} className="page" data-page="contact" id="p-contact">
      <div className="cuh">
        <img
          src={images.contactHero.url}
          width={images.contactHero.width}
          height={images.contactHero.height}
          alt=""
          decoding="async"
        />
        <div className="wrap cut">
          <div className="jwe">
            <i />
            <span>Contact Us</span>
          </div>
          <h1>Contact Us</h1>
          <p className="cus">Have a question? We’d love to hear from you.</p>
          <p>
            Whether you’re shopping for the perfect rug, need yours cleaned or repaired, or just want to learn more, we’re here to
            help.
          </p>
        </div>
        <svg className="cuc" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 8C360 44 860 58 1100 54S1390 34 1440 22V61H0Z" fill="#FCF3EA" />
        </svg>
      </div>
      <div className="wrap cug">
        <div className="cuk rv">
          <div className="jwe">
            <i />
            <span>Send Us a Message</span>
            <i />
          </div>
          <h2>
            {"Get in "}
            <em>Touch</em>
          </h2>
          <p>Fill out the form below, and we’ll get back to you shortly.</p>
          <form className="cform" id="cf">
            <div className="r">
              <div className="fld">
                <input id="f1" type="text" placeholder=" " required autoComplete="name" />
                <label htmlFor="f1">Name *</label>
              </div>
              <div className="fld">
                <input id="f2" type="email" placeholder=" " required autoComplete="email" />
                <label htmlFor="f2">Email *</label>
              </div>
            </div>
            <div className="fld">
              <input id="f3" type="tel" placeholder=" " autoComplete="tel" />
              <label htmlFor="f3">Phone</label>
            </div>
            <div className="fld">
              <textarea id="f4" placeholder=" " required />
              <label htmlFor="f4">Your Message *</label>
            </div>
            <button className="jwp">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 3 3 10.500l7 3 3 7zM21 3 10 13.500" />
              </svg>
              {"Send Message "}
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
          </form>
        </div>
        <div className="cur">
          <div className="cuk cud rv d1">
            <div>
              <div className="jwe">
                <i />
                <span>Contact Info</span>
                <i />
              </div>
              <h2>
                {"Visit or "}
                <em>Call</em>
              </h2>
              <ul>
                <li>
                  <i>
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M12 21s7-6.300 7-11.500A7 7 0 0 0 5 9.500C5 14.700 12 21 12 21z" />
                      <circle cx="12" cy="9.500" r="2.500" />
                    </svg>
                  </i>
                  <a href={mapsUrl} target="_blank" rel="noopener">
                    {settings.addressLine1}
                    <br />
                    {settings.addressLine2}
                  </a>
                </li>
                <li>
                  <i>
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
                  </i>
                  <a href={telUrl}>{settings.phone}</a>
                </li>
                <li>
                  <i>
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="8.500" />
                      <path d="M12 7v5l3.500 2" />
                    </svg>
                  </i>
                  <span>{settings.hours}</span>
                </li>
              </ul>
            </div>
            <a className="cum" href={mapsUrl} target="_blank" rel="noopener" aria-label="Open our location in Google Maps">
              <img
                src={images.contactMap.url}
                width={images.contactMap.width}
                height={images.contactMap.height}
                alt=""
                decoding="async"
                loading="lazy"
              />
              <span className="cup">
                <svg viewBox="0 0 24 30" aria-hidden="true">
                  <path d="M12 0A11 11 0 0 0 1 11c0 8 11 19 11 19s11-11 11-19A11 11 0 0 0 12 0z" fill="#762F32" />
                  <circle cx="12" cy="11" r="4" fill="#FFF4E5" />
                </svg>
                <b>Our Location</b>
              </span>
              <u>Open in Google Maps</u>
            </a>
          </div>
          <div className="cuk cuf rv d2">
            <h3>Frequently Asked Questions</h3>
            <div id="faq">
              <details>
                <summary>Do you offer rug cleaning and repair?</summary>
                <p>Yes. We clean and repair rugs in our own workshop, and we offer pick‑up and delivery.</p>
              </details>
              <details>
                <summary>Can I see how a rug will look in my room?</summary>
                <p>
                  Yes. Our Room Visualizer shows any rug at its actual size in a room like yours. You can also ask us about trying
                  a rug at home.
                </p>
              </details>
              <details>
                <summary>Do you ship outside Virginia?</summary>
                <p>Please call or message us, and we’ll go over shipping options for your location.</p>
              </details>
            </div>
          </div>
        </div>
      </div>
      <div className="cub">
        <img
          src="/images/handmade-rugs-with-fringe-folded-together.webp"
          width="1600"
          height="311"
          alt="Handmade rugs with fringe, folded together"
          decoding="async"
          loading="lazy"
        />
        <div>
          <h2>
            {"Visit Our "}
            <em>Showroom</em>
          </h2>
          <p>Come see our collection in person.</p>
          <a className="jwg" href={mapsUrl} target="_blank" rel="noopener">
            {"Get Directions "}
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
          </a>
        </div>
      </div>
      <div className="wrap">
        <ul className="jwq">
          <li>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M7 4h10l4 5-9 11L3 9zM3 9h18M9 9l3 11 3-11M7 4l2 5 3-5 3 5 2-5" />
            </svg>
            Authentic Handcrafted Rugs
          </li>
          <li>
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
            Premium Quality
          </li>
          <li>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2 6h12v10H2zM14 9h4l4 4v3h-8zM2 16h20" />
              <circle cx="6.500" cy="17.500" r="2" />
              <circle cx="17.500" cy="17.500" r="2" />
            </svg>
            {"Pick‑Up & Delivery"}
          </li>
          <li>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H5a1 1 0 0 1-1-1zM20 14h-3v5h2a1 1 0 0 0 1-1zM19 19c0 2-3 2.500-5 2.500" />
            </svg>
            Friendly, Personal Service
          </li>
        </ul>
      </div>
    </section>
  );
}
