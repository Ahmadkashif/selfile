import Link from "next/link";
import type { ReactNode } from "react";
import { Do } from "@/client/account-forms";
import { Logo } from "@/client/logo";
import { Menu } from "@/client/menu";

const main = [["/how-it-works", "How it works"], ["/method", "How we tested it"], ["/pricing", "Pricing"], ["/help", "Help"]] as const;
/** The header and footer round every public page. */
export function Site({ children, here }: { children: ReactNode; here?: string }) {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="site-head"><Link prefetch={false} className="brand" href="/"><Logo />Selfile</Link>
        <Menu><nav aria-label="Main">{main.map(([to, name]) => <Link prefetch={false} key={to} href={to} aria-current={here === to ? "page" : undefined}>{name}</Link>)}<Link prefetch={false} href="/sign-in">Sign in</Link><Link prefetch={false} href="/sign-up">Create account</Link></nav></Menu>
      </header>
      <main id="main">{children}</main>
      <footer className="site-foot"><div>
        <div><p className="brand"><Logo />Selfile</p><p>For legal document preparers. It is not a law firm, it gives no legal advice, and it is no part of the court.</p></div>
        <nav aria-label="Product"><ul>{main.map(([to, name]) => <li key={to}><Link prefetch={false} href={to}>{name}</Link></li>)}</ul></nav>
        <nav aria-label="Company"><ul><li><Link prefetch={false} href="/contact">Contact</Link></li><li><Link prefetch={false} href="/privacy">Privacy</Link></li><li><Link prefetch={false} href="/terms">Terms</Link></li></ul></nav>
      </div></footer>
    </>
  );
}
export const Start = () => <div className="row start"><span className="main-do"><Do path="/api/sample" then="/app">Open the sample jobs</Do></span><Link prefetch={false} className="quiet" href="/sign-up">Create account</Link></div>;
export const Gate = ({ title, children }: { title: string; children: ReactNode }) => <Site><div className="narrow"><h1>{title}</h1>{children}</div></Site>;
