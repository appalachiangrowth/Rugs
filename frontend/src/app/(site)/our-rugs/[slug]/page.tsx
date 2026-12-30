import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { rugSize } from "@/components/site/RugCard";
import SitePage from "@/components/site/SitePage";
import { getSite } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

async function findRug(params: Props["params"]) {
  const { slug } = await params;
  return (await getSite()).rugs.find((r) => r.slug === decodeURIComponent(slug));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await findRug(params);
  if (!r) return {};
  return {
    title: `${r.name} · Tribal Rugs Gallery`,
    description: `${r.name}, ${rugSize(r)}, ${r.material}. Handmade in ${r.origin}. View it in your room or tour our 3D showroom.`,
  };
}

export default async function Page({ params }: Props) {
  if (!(await findRug(params))) notFound();
  return <SitePage page="rug" />;
}
