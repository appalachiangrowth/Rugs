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
            <div className="eyebrow rv">Our Story</div>
            <h2 className="hl">How It All Started</h2>
            <p className="rv d1">
              My name is Mohammad Hassanzada and I came to America with my family in 2014 to escape persecution in Afghanistan. We
              found our way to Roanoke and we absolutely love this area and the wonderful community. We started our store, Tribal
              Rugs Gallery, in October of 2017 and our goal is to provide beautiful, high‑quality rugs and jewelry to the people
              of central Virginia. Our rug gallery features handcrafted rugs of many styles, colors, and sizes. We have a rug to
              meet any of your needs. We also offer handmade jewelry with unique designs and stones.
            </p>
            <p className="rv d2">
              In addition to our handcrafted oriental rugs, we provide rug repair and rug cleaning. We can handle most rug repairs
              and our rug cleaning is second to none. We will breathe life into your rug and make it look as new as possible once
              again. We offer pickup and delivery services for our rug sales, rug repair, and rug cleaning.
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
