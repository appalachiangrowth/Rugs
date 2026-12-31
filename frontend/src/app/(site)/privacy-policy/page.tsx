import SitePage from "@/components/site/SitePage";
import { TITLES } from "@/lib/site";

export const metadata = { title: TITLES.privacy };

export default function Page() {
  return <SitePage page="privacy" />;
}
