import LandingPage from "@/modules/landing/LandingPage";
import { landingMetadata } from "@/modules/landing/seo";

export const generateMetadata = () => landingMetadata("en");

/** Public landing page, in English. */
export default function HomePage() {
  return <LandingPage language="en" />;
}
