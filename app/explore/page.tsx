import type { Metadata } from "next";
import Experience from "../experience";

export const metadata: Metadata = {
  title: "Explore Seattle pay | Seattle Wage Atlas",
  openGraph: {
    title: "Explore Seattle pay | Seattle Wage Atlas",
    description: "Compare current city hourly rates by department and job title, with clear counts and summary statistics.",
    url: "https://seattle-wage-atlas.sami-ahmady-4595.chatgpt.site/explore",
    images: [{ url: "https://seattle-wage-atlas.sami-ahmady-4595.chatgpt.site/og.png", width: 1732, height: 908, alt: "Seattle Wage Atlas — The shape of city pay" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Explore Seattle pay | Seattle Wage Atlas",
    description: "Compare current city hourly rates by department and job title, with clear counts and summary statistics.",
    images: ["https://seattle-wage-atlas.sami-ahmady-4595.chatgpt.site/og.png"],
  },
};

export default function Explore() {
  return <Experience />;
}
