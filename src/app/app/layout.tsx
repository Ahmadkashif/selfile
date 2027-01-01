import Link from "next/link";
import type { ReactNode } from "react";
import { Do } from "@/client/account-forms";
import { Logo } from "@/client/logo";
import { Menu } from "@/client/menu";
import { arizonaDay, longDay as long } from "@/site/day";
import { pageWorkspace } from "@/server/page";
import { standing } from "@/server/plans";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const ws = await pageWorkspace();
  const { state, trialEndsAt, billing } = standing(ws.id);
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="app-head"><div>
        <Link className="brand" href="/app" aria-label="Selfile, your jobs"><Logo />Selfile</Link>
        <Menu><nav aria-label="Main"><Link href="/app">Jobs</Link><Link href="/app/forms">Blank forms</Link><Link href="/app/files">Files</Link><Link href="/app/history">History</Link><Link href="/app/settings">Settings</Link>{!ws.sample && <Link href="/app/account">Account</Link>}</nav>
          <p className="small">{ws.name}</p>{!ws.sample && <Do path="/api/auth/sign-out" then="/">Sign out</Do>}</Menu>
      </div></header>
      {state === "sample" && <p role="note" className="strip">These customers are made up, and this sample is deleted after 24 hours. <Link href="/sign-up">Create an account to use your own</Link></p>}
      {state === "trial" && billing && <p role="note" className="strip">Free trial until {long(arizonaDay(trialEndsAt))}. <Link href="/app/settings#plan">See plans</Link></p>}
      {state === "ended" && <p role="note" className="strip">Your free trial has ended. You can read, print and download everything. <Link href="/app/settings#plan">Choose a plan to make changes</Link></p>}
      <main id="main" className="app">{children}</main>
    </>
  );
}
