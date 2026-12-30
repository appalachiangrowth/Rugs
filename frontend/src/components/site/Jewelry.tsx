import type { SiteProps } from "./props";

export default function Jewelry({ settings, images, telUrl, page }: SiteProps) {
  return (
    <section hidden={page !== "jewelry"} className="page" data-page="jewelry" id="p-jewelry">
      <div className="jwh">
        <img
          src={images.jewelryHero.url}
          width={images.jewelryHero.width}
          height={images.jewelryHero.height}
          alt="Turquoise necklace and earrings displayed on a stand"
          decoding="async"
        />
        <div className="wrap jwt">
          <div className="jwe">
            <i />
            <span>Our Jewelry Collection</span>
            <i />
          </div>
          <h1>Coming Soon</h1>
          <p className="jws">Timeless elegance, handcrafted with care.</p>
          <p>
            {"Our handmade jewelry collection is on its way. "}
            <br />
            Stay tuned for something truly special.
          </p>
          <div className="jwb">
            <button className="jwp" data-act="jwnotify">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4" />
              </svg>
              Notify Me
            </button>
            <button className="jwg" data-act="jwsee">
              See a Preview
            </button>
          </div>
        </div>
      </div>
      <div className="wrap jw1">
        <div className="jwe rv">
          <i />
          <span>A Sneak Peek</span>
          <i />
        </div>
        <h2 className="hl">
          {"Exquisite "}
          <em>Designs</em>
        </h2>
        <p className="rv d1">
          {"From traditional craftsmanship to modern style, "}
          <br />
          each piece adds a touch of timeless beauty.
        </p>
        <div className="jwc">
          <figure className="rv">
            <div>
              <img
                src="/images/carved-ring-with-a-turquoise-stone.webp"
                width="700"
                height="659"
                alt="Carved ring with a turquoise stone"
                decoding="async"
                loading="lazy"
              />
            </div>
            <figcaption>
              <b>Rings</b>
              <span>Bold stones in carved settings</span>
            </figcaption>
          </figure>
          <figure className="rv">
            <div>
              <img
                src="/images/ornate-pendant-with-a-red-stone.webp"
                width="700"
                height="662"
                alt="Ornate pendant with a red stone"
                decoding="async"
                loading="lazy"
              />
            </div>
            <figcaption>
              <b>{"Necklaces & Pendants"}</b>
              <span>The finishing touch for any outfit</span>
            </figcaption>
          </figure>
          <figure className="rv">
            <div>
              <img
                src="/images/wide-cuff-set-with-turquoise-and-red-stones.webp"
                width="700"
                height="659"
                alt="Wide cuff set with turquoise and red stones"
                decoding="async"
                loading="lazy"
              />
            </div>
            <figcaption>
              <b>{"Bracelets & Cuffs"}</b>
              <span>Designed to stand out</span>
            </figcaption>
          </figure>
        </div>
      </div>
      <div className="jw2" id="jwgal">
        <div className="wrap">
          <div className="jwe rv">
            <i />
            <span>{"Handmade Jewelry · Unique Designs & Stones"}</span>
            <i />
          </div>
          <h2 className="hl">
            {"Jewelry "}
            <em>Gallery</em>
          </h2>
          <p className="rv d1">Real photos of jewelry from our Roanoke gallery. Select any photo to enlarge it.</p>
          <div className="jgrid jwless" id="jgrid">
            <button data-jw="0" aria-label="Open photo 1">
              <img loading="lazy" alt="Jewelry photo 1" src="/images/jewelry-photo-1.jpg" />
            </button>
            <button data-jw="1" aria-label="Open photo 2">
              <img loading="lazy" alt="Jewelry photo 2" src="/images/jewelry-photo-2.jpg" />
            </button>
            <button data-jw="2" aria-label="Open photo 3">
              <img loading="lazy" alt="Jewelry photo 3" src="/images/jewelry-photo-3.jpg" />
            </button>
            <button data-jw="3" aria-label="Open photo 4">
              <img loading="lazy" alt="Jewelry photo 4" src="/images/jewelry-photo-4.jpg" />
            </button>
            <button data-jw="4" aria-label="Open photo 5">
              <img loading="lazy" alt="Jewelry photo 5" src="/images/jewelry-photo-5.jpg" />
            </button>
            <button data-jw="5" aria-label="Open photo 6">
              <img loading="lazy" alt="Jewelry photo 6" src="/images/jewelry-photo-6.jpg" />
            </button>
            <button data-jw="6" aria-label="Open photo 7">
              <img loading="lazy" alt="Jewelry photo 7" src="/images/jewelry-photo-7.jpg" />
            </button>
            <button data-jw="7" aria-label="Open photo 8">
              <img loading="lazy" alt="Jewelry photo 8" src="/images/jewelry-photo-8.jpg" />
            </button>
            <button data-jw="8" aria-label="Open photo 9">
              <img loading="lazy" alt="Jewelry photo 9" src="/images/jewelry-photo-9.jpg" />
            </button>
            <button data-jw="9" aria-label="Open photo 10">
              <img loading="lazy" alt="Jewelry photo 10" src="/images/jewelry-photo-10.jpg" />
            </button>
            <button data-jw="10" aria-label="Open photo 11">
              <img loading="lazy" alt="Jewelry photo 11" src="/images/jewelry-photo-11.webp" />
            </button>
            <button data-jw="11" aria-label="Open photo 12">
              <img loading="lazy" alt="Jewelry photo 12" src="/images/jewelry-photo-12.jpg" />
            </button>
            <button data-jw="12" aria-label="Open photo 13">
              <img loading="lazy" alt="Jewelry photo 13" src="/images/jewelry-photo-13.jpg" />
            </button>
            <button data-jw="13" aria-label="Open photo 14">
              <img loading="lazy" alt="Jewelry photo 14" src="/images/jewelry-photo-14.jpg" />
            </button>
            <button data-jw="14" aria-label="Open photo 15">
              <img loading="lazy" alt="Jewelry photo 15" src="/images/jewelry-photo-15.jpg" />
            </button>
            <button data-jw="15" aria-label="Open photo 16">
              <img loading="lazy" alt="Jewelry photo 16" src="/images/jewelry-photo-16.webp" />
            </button>
            <button data-jw="16" aria-label="Open photo 17">
              <img loading="lazy" alt="Jewelry photo 17" src="/images/jewelry-photo-17.jpg" />
            </button>
            <button data-jw="17" aria-label="Open photo 18">
              <img loading="lazy" alt="Jewelry photo 18" src="/images/jewelry-photo-18.jpg" />
            </button>
            <button data-jw="18" aria-label="Open photo 19">
              <img loading="lazy" alt="Jewelry photo 19" src="/images/jewelry-photo-19.jpg" />
            </button>
            <button data-jw="19" aria-label="Open photo 20">
              <img loading="lazy" alt="Jewelry photo 20" src="/images/jewelry-photo-20.jpg" />
            </button>
            <button data-jw="20" aria-label="Open photo 21">
              <img loading="lazy" alt="Jewelry photo 21" src="/images/jewelry-photo-21.jpg" />
            </button>
            <button data-jw="21" aria-label="Open photo 22">
              <img loading="lazy" alt="Jewelry photo 22" src="/images/jewelry-photo-22.jpg" />
            </button>
            <button data-jw="22" aria-label="Open photo 23">
              <img loading="lazy" alt="Jewelry photo 23" src="/images/jewelry-photo-23.jpg" />
            </button>
            <button data-jw="23" aria-label="Open photo 24">
              <img loading="lazy" alt="Jewelry photo 24" src="/images/jewelry-photo-24.jpg" />
            </button>
            <button data-jw="24" aria-label="Open photo 25">
              <img loading="lazy" alt="Jewelry photo 25" src="/images/jewelry-photo-25.jpg" />
            </button>
            <button data-jw="25" aria-label="Open photo 26">
              <img loading="lazy" alt="Jewelry photo 26" src="/images/jewelry-photo-26.jpg" />
            </button>
            <button data-jw="26" aria-label="Open photo 27">
              <img loading="lazy" alt="Jewelry photo 27" src="/images/jewelry-photo-27.jpg" />
            </button>
            <button data-jw="27" aria-label="Open photo 28">
              <img loading="lazy" alt="Jewelry photo 28" src="/images/jewelry-photo-28.jpg" />
            </button>
            <button data-jw="28" aria-label="Open photo 29">
              <img loading="lazy" alt="Jewelry photo 29" src="/images/jewelry-photo-29.jpg" />
            </button>
            <button data-jw="29" aria-label="Open photo 30">
              <img loading="lazy" alt="Jewelry photo 30" src="/images/jewelry-photo-30.jpg" />
            </button>
          </div>
          <button className="jwg jwm" data-act="jwmore" aria-expanded="false" aria-controls="jgrid">
            View All 30 Photos
          </button>
        </div>
      </div>
      <div className="wrap">
        <div className="jwl">
          <img
            src="/images/fine-chain-bracelet-with-a-turquoise-stone.webp"
            width="1000"
            height="585"
            alt="Fine chain bracelet with a turquoise stone"
            decoding="async"
            loading="lazy"
          />
          <div>
            <div className="jwe rv">
              <i />
              <span>Be the First to Know</span>
              <i />
            </div>
            <h2>
              {"Stay in the "}
              <em>Loop</em>
            </h2>
            <p>Sign up and we’ll let you know as soon as our jewelry collection launches.</p>
            <form id="jwform" action="#">
              <label>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m4 7 8 6 8-6" />
                </svg>
                <input
                  id="jwmail"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="Enter your email address"
                  aria-label="Your email address"
                />
              </label>
              <button className="jwp">Subscribe</button>
            </form>
          </div>
        </div>
        <div className="jwv">
          <div>
            <h3>Can’t wait? See it in person.</h3>
            <p>{`${settings.addressLine1}, ${settings.addressLine2}`}</p>
          </div>
          <a className="jwg" href={telUrl}>{`Call ${settings.phone}`}</a>
          <button className="jwp" data-r="contact">
            {"Plan Your Visit "}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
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
            </svg>{" "}
            Handmade Jewelry{" "}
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
              <path d="M12 3l2.2 5.8L20 11l-5.800 2.200L12 19l-2.200-5.800L4 11l5.800-2.200zM19 3v4M17 5h4" />
            </svg>
            {"Unique Designs & Stones"}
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
              <path d="M12 21s7-6.300 7-11.500A7 7 0 0 0 5 9.500C5 14.700 12 21 12 21z" />
              <circle cx="12" cy="9.500" r="2.500" />
            </svg>
            On Display in Roanoke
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
            Friendly Phone Support
          </li>
        </ul>
        <div className="jwo" aria-hidden="true">
          <i />
          <b />
          <i />
        </div>
      </div>
    </section>
  );
}
