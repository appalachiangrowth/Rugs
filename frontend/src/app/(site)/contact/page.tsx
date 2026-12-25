import SitePage from "@/components/site/SitePage";
import { TITLES } from "@/lib/site";

export const metadata = { title: TITLES.contact };

export default function Page() {
  return <SitePage page="contact" />;
}
