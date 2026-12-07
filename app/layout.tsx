import type { Metadata } from "next";
import "./globals.css";
import "./entry.css";
export const metadata: Metadata = {
  metadataBase: new URL("https://seattle-wage-atlas.sami-ahmady-4595.chatgpt.site"),
  title: "Seattle Wage Atlas | The shape of city pay",
  description: "Explore Seattle hourly rates by department and job title, with group sizes and data quality from the city’s live wage dataset.",
  openGraph: {
    title: "Seattle Wage Atlas",
    description: "The shape of city pay. Explore current hourly rates by department and job title.",
    url: "https://seattle-wage-atlas.sami-ahmady-4595.chatgpt.site",
    type: "website",
    images: [{ url: "https://seattle-wage-atlas.sami-ahmady-4595.chatgpt.site/og.png", width: 1732, height: 908, alt: "Seattle Wage Atlas — The shape of city pay" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Seattle Wage Atlas",
    description: "The shape of city pay. Explore current hourly rates by department and job title.",
    images: ["https://seattle-wage-atlas.sami-ahmady-4595.chatgpt.site/og.png"],
  },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
