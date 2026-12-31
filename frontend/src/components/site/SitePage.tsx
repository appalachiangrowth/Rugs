import { getSite, mapsUrl, resolveImages, telUrl, TITLES, type PageKey } from "@/lib/site";
import type { SiteProps } from "./props";
import Cleaning from "./Cleaning";
import Contact from "./Contact";
import Footer from "./Footer";
import Header from "./Header";
import Home from "./Home";
import Intro from "./Intro";
import Jewelry from "./Jewelry";
import Legal from "./Legal";
import OurRugs from "./OurRugs";
import OurStory from "./OurStory";
import Overlay from "./Overlay";
import RoomPlanner from "./RoomPlanner";
import RugDetail from "./RugDetail";
import Showroom from "./Showroom";
import SiteEngine from "./SiteEngine";

/* The whole website. Every address sends all the pages and shows one of them, so moving between pages is instant. */
export default async function SitePage({ page }: { page: PageKey }) {
  const site = await getSite();
  const rugs = site.rugs.map((r, index) => ({ ...r, index }));
  const props: SiteProps = {
    page,
    settings: site.settings,
    images: resolveImages(site.images),
    mapsUrl: mapsUrl(site.settings),
    telUrl: telUrl(site.settings.phone),
    rugs,
    featured: site.featured.map((slug) => rugs.find((r) => r.slug === slug)!).filter(Boolean),
    maxLength: Math.max(1, ...rugs.map((r) => r.lengthFt)),
  };
  /* one picture per rug, shared by the lists, the 3D showroom and the room views */
  const pictures = rugs.map((r) => `.rt${r.index}{background-image:url("${r.imageUrl}")}`).join("");
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: pictures }} />
      <Header {...props} />
      <Intro />
      <main id="view">
        <Home {...props} />
        <OurStory {...props} />
        <OurRugs {...props} />
        <RugDetail {...props} />
        <Jewelry {...props} />
        <Cleaning {...props} />
        <Contact {...props} />
        {(page === "privacy" || page === "terms" || page === "waiver") && <Legal page={page} />}
      </main>
      <Footer {...props} />
      <Showroom {...props} />
      <RoomPlanner />
      <Overlay />
      <SiteEngine rugs={site.rugs} settings={site.settings} telUrl={props.telUrl} mapsUrl={props.mapsUrl} titles={TITLES} />
    </>
  );
}
