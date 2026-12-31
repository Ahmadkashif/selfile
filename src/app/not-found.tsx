import type { Metadata } from "next";
// Next.js puts this page inside every other one, the customer's private page too. So it holds no name and no word about our work.
const title = "Page not found";
export const metadata: Metadata = { title: { absolute: title }, description: title, robots: "noindex", openGraph: { title, siteName: "", description: "", images: [] }, twitter: { card: "summary", title, description: "", images: [] } };
export default function NotFound() { return <main className="narrow"><h1>We can&apos;t find that page</h1><p>The link may be old or closed.</p><p><a href="/">Go to the home page</a></p></main>; }
