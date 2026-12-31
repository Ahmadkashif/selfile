import type { Metadata } from "next";
import { ContactForm } from "@/client/contact";
import { Gate } from "@/site/frame";
export const metadata: Metadata = { title: "Contact", description: "Write to Selfile." };
export default function Page() { return <Gate title="Write to us"><p>A question, a form version we don&apos;t know, or a county you need. Please leave out the private details of a customer.</p><ContactForm /></Gate>; }
