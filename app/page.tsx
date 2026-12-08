import { ExperienceSwitch } from "@/components/demo-experience";
import { VeyraLogo } from "@/components/veyra-logo";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { InkwellScrollComic } from "@/components/ui/inkwell-scroll-comic";
import "./landing.css";

const chapters = [
  {title:"Bir kaydırmayla keşfet", text:"Sağa kaydır, işlemi gör.", href:"/discover"},
  {title:"CopyGuard ile sınır koy", text:"Tutarı sen seç. Son onay sende.", href:"/social"},
  {title:"Önce sanal bakiyeyle dene", text:"Cüzdan bağlamadan pratik yap.", href:"/portfolio"},
];
export default function Home() {
  return <main className="landing" lang="tr">
    <header><VeyraLogo /><Link href="/dashboard">Uygulamaya gir <ArrowUpRight size={16}/></Link><ExperienceSwitch /></header>
    <section className="opening"><div className="opening-copy">
      <h1>İşlemi keşfet.<br/><em>Karar senin.</em></h1>
      <p>Piyasaları kaydırarak keşfet. İstersen sanal bakiyeyle dene.</p>
      <Link className="start" href="/discover">Keşfe başla <ArrowUpRight size={18}/></Link>
    </div><div className="comic-wrap"><InkwellScrollComic height="clamp(330px, 54svh, 560px)" name="Veyra" assets="/story/" captions={["Bir işlem dikkatini çekiyor.","Kaydır ve kaynağına bak.","Aynı pozisyon, farklı bir risk.","CopyGuard fiyatı ve senin sınırlarını kontrol eder.","Sanal bakiyeyle fikrini dene.","Devnet işlemini yalnızca sen onaylarsın."]} outro="Sıradaki kararı sen ver." cta={{label:"Dashboard ↗",href:"/dashboard"}}/></div></section>
    <section aria-label="Veyra özellikleri" className="chapters">{chapters.map((c)=><Link href={c.href} key={c.href}><h2>{c.title} <ArrowUpRight size={16}/></h2><p>{c.text}</p></Link>)}</section>
  </main>
}


