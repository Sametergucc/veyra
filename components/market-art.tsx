import type { CSSProperties } from "react";

const subjects = [
  { match: /\b(BTC|Bitcoin)\b/i, mark: "₿", tag: "Bitcoin", tone: "#b76920" },
  { match: /\b(ETH|Ethereum)\b/i, mark: "Ξ", tag: "Ethereum", tone: "#635f99" },
  { match: /\b(SOL|Solana)\b/i, mark: "≋", tag: "Solana", tone: "#387667" },
  { match: /\b(DOGE|Dogecoin)\b/i, mark: "Ð", tag: "Dogecoin", tone: "#99752e" },
  { match: /fed|rates|inflation|gdp/i, mark: "🏛️", tag: "Economy", tone: "#7e513c" },
  { match: /election|president|vote/i, mark: "🗳️", tag: "Politics", tone: "#546f89" },
  { match: /cup|league|match|champion/i, mark: "🏆", tag: "Sports", tone: "#426a49" },
];

export function MarketArt({ title }: { title: string }) {
  const seed = Array.from(title).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
  const ticker = title.match(/\b([A-Z0-9]{2,10})-PERP\b/)?.[1];
  const subject = subjects.find(s => s.match.test(title));
  const tag = subject?.tag ?? ticker ?? title.split(/\s+/).slice(0, 2).join(" ");
  const style = {"--art-tone": subject?.tone ?? `hsl(${seed % 360} 28% 37%)`, "--art-angle": `${seed % 65 - 32}deg`} as CSSProperties;
  return <div className="market-art" style={style} aria-hidden="true">
    <span className="art-orbit" /><b>{subject?.mark ?? tag.slice(0, 3).toUpperCase()}</b><small>{tag}</small>
  </div>;
}
