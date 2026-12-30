import type { SiteProps } from "./props";

export default function OurStory({ images, page }: SiteProps) {
  return (
    <section hidden={page !== "story"} className="page" data-page="story" id="p-story">
      <div className="stban">
        <h1>Our Story</h1>
        <img
          src={images.storyHero.url}
          width={images.storyHero.width}
          height={images.storyHero.height}
          alt="Our Story. Timeless rugs. A lasting legacy. Hands weaving a patterned rug on a wooden loom."
          decoding="async"
        />
      </div>
      <div className="sec wrap">
        <div className="story2">
          <div className="sttx">
            <div className="eyebrow rv">Since 2017</div>
            <h2 className="hl">How It All Started</h2>
            <p className="rv d1">
              My name is Mohammad Hassanzada, and I came to America with my family in 2014 to escape persecution in Afghanistan.
              We found our way to Roanoke, and we absolutely love this area and its wonderful community. We opened our store,
              Tribal Rugs Gallery, in October 2017 with one goal: to bring beautiful, high‑quality rugs and jewelry to the people
              of central Virginia. Our gallery features handcrafted rugs in a wide range of styles, colors, and sizes, so you can
              find the right one for your home. We also offer handmade jewelry with unique designs and stones.
            </p>
            <p className="rv d2">
              In addition to selling handcrafted Oriental rugs, we offer professional rug cleaning and repair. We can handle most
              repairs, and our cleaning is second to none. We’ll breathe new life into your rug and get it looking as close to new
              as possible. We also offer pick‑up and delivery for rug sales, cleaning, and repairs.
            </p>
          </div>
          <div className="stph clip">
            <img
              id="stfound"
              data-k="founders"
              src="/images/mohammad-showing-a-rug.jpg"
              alt="Mohammad Hassanzada showing a hand-knotted rug in the gallery"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
