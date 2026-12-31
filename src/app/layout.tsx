import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { product } from "@config";
import "./globals.css";

const text = localFont({ src: "../fonts/atkinson-next.woff2", weight: "200 800", variable: "--text", display: "swap" });
/** Only for what a customer typed or chose, as it stands on the form. */
const typed = localFont({ src: "../fonts/courier-prime.woff2", weight: "400", variable: "--typed", preload: false, display: "swap" });

export function generateMetadata(): Metadata {
  const description = "For legal document preparers in Maricopa County, Arizona. The customer chooses, the court's own divorce forms are filled in, and every box keeps the question, the choices and the time.";
  return {
    metadataBase: new URL(process.env.APP_URL || `http://127.0.0.1:${process.env.PORT || product.port}`),
    title: { default: `${product.name}: a record behind every box`, template: `%s | ${product.name}` }, description,
    openGraph: { siteName: product.name, type: "website", description, images: [{ url: "/share.png", width: 1200, height: 630, alt: "A filled petition with a pink copy behind it that shows who chose a box, and when" }] },
    twitter: { card: "summary_large_image" },
  };
}
// The public address is set when the server starts, not when it is built.
export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${text.variable} ${typed.variable}`}><body>{children}</body></html>;
}
