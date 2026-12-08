import { ExperienceSwitch } from "@/components/demo-experience";
import { VeyraLogo } from "@/components/veyra-logo";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { InkwellScrollComic } from "@/components/ui/inkwell-scroll-comic";
import "./landing.css";

const chapters = [
  {title:"Swipe to discover", text:"Swipe right to inspect a trade.", href:"/discover"},
  {title:"Set limits with CopyGuard", text:"Choose your amount. Review before confirming.", href:"/social"},
  {title:"Try a paper trade", text:"Practice without connecting a wallet.", href:"/portfolio"},
];
export default function Home() {
  return <main className="landing" lang="en">
    <header><VeyraLogo /><Link href="/dashboard">Open app <ArrowUpRight size={16}/></Link><ExperienceSwitch /></header>
    <section className="opening"><div className="opening-copy">
      <h1>Discover a trade.<br/><em>Make your call.</em></h1>
      <p>Swipe through markets and try a trade with virtual funds.</p>
      <Link className="start" href="/discover">Start exploring <ArrowUpRight size={18}/></Link>
    </div><div className="comic-wrap"><InkwellScrollComic height="clamp(330px, 54svh, 560px)" name="Veyra" assets="/story/" captions={["A trade catches your eye.","Swipe to see the source.","Same position, different risk.","CopyGuard checks the price against your limits.","Test your idea with virtual funds.","You approve every devnet trade."]} outro="Make your next move." cta={{label:"Dashboard ↗",href:"/dashboard"}}/></div></section>
    <section aria-label="Veyra features" className="chapters">{chapters.map((c)=><Link href={c.href} key={c.href}><h2>{c.title} <ArrowUpRight size={16}/></h2><p>{c.text}</p></Link>)}</section>
  </main>
}


