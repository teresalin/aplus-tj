import { notFound } from "next/navigation";

import LandingPage from "@/modules/landing/LandingPage";
import { languageAt } from "@/modules/landing/languages";
import { landingMetadata } from "@/modules/landing/seo";

type Props = { params: Promise<{ language: string }> };

async function languageOf({ params }: Props) {
  return languageAt(`/${(await params).language}`) ?? notFound();
}

export async function generateMetadata(props: Props) {
  return landingMetadata(await languageOf(props));
}

/** Public landing page in another language, such as /zh-TW. */
export default async function LocalizedHomePage(props: Props) {
  return <LandingPage language={await languageOf(props)} />;
}
