"use client";
import { useEffect, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { PublicKey } from "@solana/web3.js";
import { AnimatePresence } from "motion/react";
import { MarketArt } from "./market-art";
import { Swipe } from "./swipe";
import { PaperTicket } from "./paper";
import { rank } from "@/lib/risk-settings";
import {
  activityEvidence,
  marketEvidence,
  traderEvidence,
} from "@/lib/intelligence";
import { Intel, Ask } from "./intelligence";
import { Trading, useAddress } from "./trading";
import { getJson } from "./market-inspector";
import { usePreferences } from "@/lib/preferences";
import { receipts } from "@/lib/execution-client";
import { loadBurner } from "@/lib/burner";
import { formatRaw } from "@/lib/amount";
import type { PredictionMarket, PerpetualMarket } from "@/lib/domain";
import {
  demoWallet,
  toggle,
  uniqueActivity,
  type TraderProfile,
  type PredictionActivity,
  type PerpPosition,
  type Notification,
} from "@/lib/social";

type Item =
  | { kind: "trade"; data: PredictionActivity }
  | { kind: "prediction"; data: PredictionMarket }
  | { kind: "perp"; data: PerpetualMarket }
  | { kind: "position"; data: PerpPosition };
const filters = [
  "For You",
  "Latest",
  "All",
  "Following",
  "Traders",
  "Prediction markets",
  "Perpetual markets",
  "Saved",
] as const;
const url = (sig: string) =>
  "https://explorer.solana.com/tx/" + sig + "?cluster=devnet";
const short = (address: string) =>
  address.slice(0, 5) + "…" + address.slice(-5);
const name = (wallet: string) =>
  wallet === demoWallet
    ? "Prova cüzdanı A"
    : wallet === "EjfFUTSG9RZJqdm6Q7zJTvy3sVBEUhbrTY89FzDFDvAm"
      ? "Prova cüzdanı B"
      : short(wallet);
const key = (item: Item) => item.data.id;
const tradeCache = (id: string) => "veyra:saved-activity:" + id;
const sleepTime = 60000;

function renderCardInfo(content: React.ReactNode, collapsed: boolean) {
  return collapsed ? <details className="discovery-facts"><summary>Piyasa bilgileri</summary>{content}</details> : content;
}
function DiscoveryCover({ card, heading }: { card: Item; heading: string }) {
  const title = card.kind === "prediction" || card.kind === "perp" ? card.data.title : heading;
  const labels = { prediction: "Tahmin piyasası", perp: "Vadeli piyasa", trade: "Cüzdan işlemi", position: "Açık pozisyon" };
  return <div className="discovery-cover">
    <MarketArt title={title} />
    <span className="print-caption">{labels[card.kind]}</span>
    <h3>{title}</h3>
    <div className="discovery-number">
      {card.kind === "prediction" ? <><span>EVET <b>{(card.data.yesPrice * 100).toFixed(1)}¢</b></span><span>HAYIR <b>{(card.data.noPrice * 100).toFixed(1)}¢</b></span></>
        : card.kind === "perp" ? <span>Son işlem <b>{card.data.lastFill} dUSDT</b></span>
        : card.kind === "position" ? <span>Yön <b>{card.data.direction}</b></span>
        : <span>{card.data.action === "buy" ? "Alım" : "İşlem"} <b>{card.data.outcome}</b></span>}
    </div>
  </div>;
}
function Activity({ e }: { e: PredictionActivity }) {
  return (
    <>
      <p>
        {name(e.wallet)} · {e.protocol} · {e.action} {e.outcome}
      </p>
      <p>
        Miktar {e.tokens ? formatRaw(e.tokens) : "unavailable"} tokens ·{" "}
        {e.cash ? formatRaw(e.cash) : "unavailable"} mUSDC · Ücret dahil fiyat {e.entry?.toFixed(6) ?? "unavailable"}
      </p>
      <p>
        Onaylı devnet işlemi · {new Date(e.time).toISOString()} · Gözlem{" "}
        {new Date(e.observedAt).toISOString()}
      </p>
      <a href={url(e.signature)}>Kaynak işlemi aç</a>
    </>
  );
}

function Profile({
  p,
  follow,
  following,
  inspect,
}: {
  p: TraderProfile;
  follow: () => void;
  following: boolean;
  inspect: (e: PredictionActivity) => void;
}) {
  return (
    <section className="panel">
      <h2>{name(p.wallet)}</h2>
      <Ask e={traderEvidence(p)} />
      <p>{p.wallet}</p>
      <p>
        Wallet ownership{" "}
        {p.verified ? "verified by message signature" : "unverified"} ·{" "}
        {p.performance.observedTrades} trades observed in the last eight wallet
        signatures · Lifetime PnL and win rate unavailable.
      </p>
      <button onClick={follow}>{following ? "Unfollow" : "Follow"}</button>
      <p>
        Last supported trade{" "}
        {p.activity[0]
          ? new Date(p.activity[0].time).toISOString()
          : "unavailable"}{" "}
        · Devnet RPC · Checked {new Date(p.observedAt).toISOString()}
      </p>
      <h3>Positions</h3>
      {!p.positions.length && <p>No supported position observed.</p>}
      {p.positions.map((pos) => (
        <p key={pos.type + pos.market}>
          {pos.market} ·{" "}
          {pos.type === "prediction"
            ? formatRaw(pos.YES) + " YES · " + formatRaw(pos.NO) + " NO"
            : pos.direction +
              " · " +
              Number(pos.size) / 1e9 +
              " base units · leverage unavailable"}
        </p>
      ))}
      <h3>Recent activity</h3>
      {p.activity.map((e) => (
        <div key={e.id}>
          <Activity e={e} />
          {e.action === "buy" && (
            <button onClick={() => inspect(e)}>Preview copy</button>
          )}
        </div>
      ))}
    </section>
  );
}

export function SocialScreen({
  discover = false,
  initialWallet = "",
}: {
  discover?: boolean;
  initialWallet?: string;
}) {
  const pref = usePreferences(),
    wallet = useAddress();
  const [selected, select] = useState(initialWallet || demoWallet),
    [input, setInput] = useState(""),
    [message, setMessage] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>(
      discover ? "For You" : "All",
    ),
    [passed, setPassed] = useState<string[]>([]),
    [detail, setDetail] = useState<Item | null>(null),
    [copy, setCopy] = useState<PredictionActivity | null>(null),
    [amount, setAmount] = useState("");
  const [copyMode, setCopyMode] = useState<"paper" | "devnet">("devnet");
  const [perpCopy, setPerpCopy] = useState<PerpPosition | null>(null);
  const addresses = [
    ...new Set(
      [demoWallet, ...pref.following, wallet.address, selected].filter(Boolean),
    ),
  ];
  const enabled = pref.mode !== "mainnet-read-only";
  const queries = useQueries({
    queries: addresses.map((w) => ({
      queryKey: ["profile", w],
      queryFn: () =>
        getJson<TraderProfile>("/api/social?wallet=" + encodeURIComponent(w)),
      enabled,
      refetchInterval: sleepTime,
      staleTime: 20000,
      retry: false,
    })),
  });
  const profiles = queries.flatMap((q) => (q.data ? [q.data] : []));
  const recent = useQuery({
    queryKey: ["recent-traders"],
    queryFn: () => getJson<{ wallets: string[] }>("/api/traders"),
    enabled: false,
    retry: false,
  });
  const markets = useQuery({
    queryKey: ["prediction", "devnet"],
    queryFn: () => getJson<{ markets: PredictionMarket[] }>("/api/markets"),
    enabled,
    staleTime: 20000,
  });
  const perps = useQuery({
    queryKey: ["velocity-discovery"],
    queryFn: () => getJson<{ markets: PerpetualMarket[] }>("/api/perpetuals"),
    enabled,
    staleTime: sleepTime,
  });
  const events = uniqueActivity(profiles.flatMap((p) => p.activity)).sort(
    (a, b) =>
      Number(pref.following.includes(b.wallet)) -
        Number(pref.following.includes(a.wallet)) ||
      b.time - a.time ||
      a.id.localeCompare(b.id),
  );
  const selectedProfile = profiles.find((p) => p.wallet === selected);
  const saved =
    enabled && typeof window !== "undefined"
      ? pref.savedTrades.flatMap((id) => {
          try {
            const raw = localStorage.getItem(tradeCache(id));
            return raw ? [JSON.parse(raw) as PredictionActivity] : [];
          } catch {
            return [];
          }
        })
      : [];
  const positions = profiles.flatMap((p) =>
    p.positions.filter((v): v is PerpPosition => v.type === "perpetual"),
  );
  const cards: Item[] = [
    ...uniqueActivity([
      ...events,
      ...saved.filter((s) => !events.some((e) => e.id === s.id)),
    ])
      .filter((e) => filter !== "Saved" || pref.savedTrades.includes(e.id))
      .filter(
        (e) => filter !== "Following" || pref.following.includes(e.wallet),
      )
      .filter(() =>
        ["All", "For You", "Latest", "Following", "Traders", "Saved"].includes(
          filter,
        ),
      )
      .map((data) => ({ kind: "trade" as const, data })),
    ...positions
      .filter(
        (p) =>
          ["All", "For You", "Latest"].includes(filter) ||
          filter === "Traders" ||
          (filter === "Following" && pref.following.includes(p.wallet)) ||
          filter === "Perpetual markets",
      )
      .map((data) => ({ kind: "position" as const, data })),
    ...(markets.data?.markets ?? [])
      .filter(
        (m) =>
          ["All", "For You", "Latest"].includes(filter) ||
          filter === "Prediction markets" ||
          (filter === "Saved" && pref.watchlist.includes(m.id)),
      )
      .map((data) => ({ kind: "prediction" as const, data })),
    ...(perps.data?.markets ?? [])
      .filter(
        (m) =>
          ["All", "For You", "Latest"].includes(filter) ||
          filter === "Perpetual markets" || (filter === "Saved" && pref.watchlist.includes(m.id)),
      )
      .map((data) => ({ kind: "perp" as const, data })),
  ];
  const reference = Math.max(
    0,
    ...profiles.map((p) => p.observedAt),
    markets.dataUpdatedAt,
    perps.dataUpdatedAt,
  );
  const ranked = cards.map((item) => {
    const activity =
      item.kind === "trade" || item.kind === "position" ? item.data : null;
    const time =
      item.kind === "trade"
        ? item.data.time
        : item.kind === "position"
          ? item.data.observedAt
          : Date.parse(item.data.provenance.observedAt);
    const type =
      item.kind === "perp" || item.kind === "position"
        ? "perpetual"
        : "prediction";
    return {
      item,
      time,
      ...rank(
        !!activity && pref.following.includes(activity.wallet),
        pref.savedTrades.includes(item.data.id) ||
          pref.watchlist.includes(activity?.market ?? item.data.id),
        pref.risk.preferred === type,
        time,
        reference,
      ),
    };
  });
  if (filter === "For You" || filter === "Latest")
    ranked.sort(
      (a, b) =>
        (filter === "For You" ? b.score - a.score : 0) ||
        b.time - a.time ||
        key(a.item).localeCompare(key(b.item)),
    );
  const recommendation = ranked.find((c) => !passed.includes(key(c.item)));
  const card = recommendation?.item;
  const nextCard = ranked.find(row => row.item !== card && !passed.includes(key(row.item)))?.item;
  const [socialTab, setSocialTab] = useState("Akış");
  const researchMarket =
    card?.kind === "trade"
      ? markets.data?.markets.find((m) => m.id === card.data.market)
      : card?.kind === "position"
        ? perps.data?.markets.find((m) => m.id === card.data.market)
        : card?.data;
  const notifications = useNotifications(
    profiles,
    pref.following,
    wallet.address,
    pref.mode === "devnet",
    pref.watchlist,
  );
  const loadingCards =
    queries.some((q) => q.isPending) || markets.isPending || perps.isPending;
  function follow(w: string) {
    if (!pref.following.includes(w) && pref.following.length >= 6) {
      setMessage("Tracking limit is six followed wallets.");
      return;
    }
    pref.update({ following: toggle(pref.following, w) });
  }
  function openCopy(e: PredictionActivity) {
    setPerpCopy(null);
    setCopyMode(pref.mode === "paper" ? "paper" : "devnet");
    setCopy(e);
    setAmount("");
    setDetail(null);
  }
  function inspect(item: Item) {
    setDetail(item);
    if (item.kind === "trade" || item.kind === "position")
      select(item.data.wallet);
  }
  function advance() {
    if (card) {
      setPassed((old) => [...old, key(card)]);
      setDetail(null);
      setCopy(null);
    }
  }
  function right() {
    if (card?.kind === "trade" && card.data.action === "buy")
      openCopy(card.data);
    else if (card?.kind === "position") {
      setPerpCopy(card.data);
      setDetail(null);
      setCopy(null);
    } else if (card) inspect(card);
  }
  async function verify() {
    try {
      const post = async (body: Record<string, string>) => {
        const r = await fetch("/api/ownership", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ wallet: wallet.address, ...body }),
        });
        const d = await r.json();
        if (!r.ok) throw Error(d.error);
        return d;
      };
      const challenge = await post({});
      const bytes = new TextEncoder().encode(challenge.message);
      let sig: Uint8Array;
      if (wallet.extension.publicKey) {
        if (!wallet.extension.signMessage)
          throw Error("Wallet does not support message signing.");
        sig = await wallet.extension.signMessage(bytes);
      } else {
        const burner = loadBurner();
        if (burner.publicKey.toBase58() !== wallet.address)
          throw Error("Wallet changed.");
        const seed = burner.secretKey.slice(0, 32);
        const pkcs8 = Uint8Array.from([
          ...Uint8Array.from([
            48, 46, 2, 1, 0, 48, 5, 6, 3, 43, 101, 112, 4, 34, 4, 32,
          ]),
          ...seed,
        ]);
        const k = await crypto.subtle.importKey(
          "pkcs8",
          pkcs8,
          { name: "Ed25519" },
          false,
          ["sign"],
        );
        sig = new Uint8Array(await crypto.subtle.sign("Ed25519", k, bytes));
      }
      await post({
        id: challenge.id,
        signature: btoa(String.fromCharCode(...sig)),
      });
      await queries[addresses.indexOf(wallet.address)].refetch();
      setMessage("Wallet ownership verified for 24 hours.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Verification unavailable.");
    }
  }
  if (!enabled)
    return (
      <p className="panel">
        Select Solana devnet or paper in Settings to view sourced wallet
        activity.
      </p>
    );
  const title = (id: string) =>
    markets.data?.markets.find((m) => m.id === id)?.title ||
    perps.data?.markets.find((m) => m.id === id)?.title ||
    id;
  return (
    <>
      {!discover && <div className="social-tabs" role="group" aria-label="Sosyal bölümler">{["Akış", "Cüzdanlar", "Bildirimler"].map((tab,i) => <button key={tab} aria-pressed={socialTab === tab} onClick={() => {setSocialTab(tab);setCopy(null);setPerpCopy(null);setDetail(null);}}><span aria-hidden="true">{["📰","👥","🔔"][i]}</span> {tab}</button>)}</div>}
      {!discover && socialTab === "Cüzdanlar" && (
        <section className="panel">
          <h2>Tracked wallets</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              try {
                const w = new PublicKey(input.trim()).toBase58();
                if (w !== input.trim()) throw Error();
                select(w);
                if (!pref.following.includes(w)) follow(w);
                setInput("");
              } catch {
                setMessage("Enter a valid Solana public address.");
              }
            }}
          >
            <label>
              Public wallet address
              <input value={input} onChange={(e) => setInput(e.target.value)} />
            </label>
            <button>Add and follow</button>
          </form>
          <button
            disabled={recent.isFetching}
            onClick={() => void recent.refetch()}
          >
            Discover recent PREDICT traders
          </button>
          {recent.error && <p role="alert">{recent.error.message}</p>}
          {recent.data &&
            (recent.data.wallets.length ? (
              recent.data.wallets.map((w) => (
                <button key={w} onClick={() => select(w)}>
                  {name(w)}
                </button>
              ))
            ) : (
              <p>No supported trades among the last four program signatures.</p>
            ))}
          <label>
            Profile
            <select value={selected} onChange={(e) => select(e.target.value)}>
              {addresses.map((a) => (
                <option key={a} value={a}>
                  {name(a)} {pref.following.includes(a) ? "· Following" : ""}
                </option>
              ))}
            </select>
          </label>
          {pref.mode === "devnet" && wallet.address && (
            <button onClick={() => void verify()}>
              Verify my wallet ownership
            </button>
          )}
          {selectedProfile && (
            <Profile
              p={selectedProfile}
              follow={() => follow(selected)}
              following={pref.following.includes(selected)}
              inspect={openCopy}
            />
          )}
        </section>
      )}
      {!discover && <small>Takiplerin ve kayıtların bu tarayıcıda saklanır.</small>}
      {message && <p role="status">{message}</p>}
      {(discover || socialTab === "Akış") && <>
      <div className="feed-tabs" role="group" aria-label="Feed filter">
        {filters.map((f) => <button key={f} type="button" aria-pressed={filter === f} onClick={() => { setFilter(f); setDetail(null); setCopy(null); setPerpCopy(null); setPassed([]); }}>{discover ? ({"For You":"Senin için",Latest:"Yeni",All:"Tümü",Following:"Takip",Traders:"Yatırımcılar","Prediction markets":"Tahmin","Perpetual markets":"Vadeli",Saved:"Kayıtlı"})[f] : f}</button>)}
      </div>
      {[...queries, markets, perps].some(q => q.isError) && <button onClick={() => { for (const q of [...queries, markets, perps]) if (q.isError) void q.refetch(); }}>Kaynakları yeniden dene</button>}
      {queries.some((q) => q.isPending) && (
        <p role="status">Cüzdan işlemleri okunuyor…</p>
      )}
      {[
        ...new Set(
          [...queries, markets, perps]
            .flatMap((q) => (q.error ? [q.error.message] : []))
            .concat(profiles.flatMap((p) => p.warnings)),
        ),
      ].map((t) => (
        <p role="alert" key={t}>
          {t}
        </p>
      ))}
      <div hidden={discover && !!(detail || copy || perpCopy)} className={discover ? "swipe-stage real-stack" : undefined}>{discover && nextCard && <div className="upcoming-card" aria-hidden="true"><DiscoveryCover card={nextCard} heading={nextCard.kind === "trade" || nextCard.kind === "position" ? title(nextCard.data.market) : ""}/></div>}<AnimatePresence mode="wait">
        {card && (
          <Swipe deck={discover} key={key(card)} left={advance} right={() => { right(); if(discover) requestAnimationFrame(() => document.getElementById("preview-start")?.scrollIntoView({block:"start"})); }}>
            {discover && <DiscoveryCover card={card} heading={card.kind === "trade" || card.kind === "position" ? title(card.data.market) : ""} />}
            {renderCardInfo(card.kind === "trade" ? (
              <>
                <span className="eyebrow">OBSERVED TRADE</span><h3>{title(card.data.market)}</h3>
                <Activity e={card.data} />
                <Ask
                  e={activityEvidence(card.data)}
                  label="Ask about this fill"
                />
                <p className="source-line">
                  {card.data.wallet} · Wallet ownership{" "}
                  {profiles.find((p) => p.wallet === card.data.wallet)?.verified
                    ? "verified"
                    : "unverified"}{" "}
                  ·{" "}
                  {Math.max(
                    0,
                    Math.floor((card.data.observedAt - card.data.time) / 60000),
                  )}{" "}
                  min old when observed
                </p>
                <a href={"/social?wallet=" + card.data.wallet}>
                  Trader profile
                </a>
                <p className="discovery-price-line">
                  Current YES / NO marginal prices ·{" "}
                  {markets.data?.markets
                    .find((m) => m.id === card.data.market)
                    ?.yesPrice.toFixed(4) ?? "unavailable"}{" "}
                  /{" "}
                  {markets.data?.markets
                    .find((m) => m.id === card.data.market)
                    ?.noPrice.toFixed(4) ?? "unavailable"}
                </p>
              </>
            ) : card.kind === "position" ? (
              <p>
                {title(card.data.market)} · {card.data.direction} ·{" "}
                {Number(card.data.size) / 1e9} base units · Velocity read-only ·{" "}
                {card.data.wallet} · {card.data.source} · {card.data.network} ·
                Observed {new Date(card.data.observedAt).toISOString()}
              </p>
            ) : (
              <>
                <span className="eyebrow">{card.kind === "prediction" ? "PREDICTION MARKET" : "PERPETUAL MARKET"}</span><h3>{card.data.title}</h3>
                <p className="source-line">
                  {card.data.provenance.source} · {card.data.provenance.network}{" "}
                  · {card.data.provenance.observedAt}
                </p>
                {card.kind === "prediction" ? (
                    <p className="discovery-price-line">
                    YES {card.data.yesPrice.toFixed(4)} · NO{" "}
                    {card.data.noPrice.toFixed(4)} · Reserves{" "}
                    {formatRaw(card.data.liquidity.yesReserveRaw)} YES /{" "}
                    {formatRaw(card.data.liquidity.noReserveRaw)} NO · Expires{" "}
                    {card.data.expiry} · {card.data.resolution}. YES affirms the
                    title. Additional rules unavailable.
                  </p>
                ) : (
                    <p className="discovery-price-line">
                    Last fill {card.data.lastFill} dUSDT · Funding{" "}
                    {card.data.fundingQuotePerBase} dUSDT/base · Execution
                    unavailable
                  </p>
                )}
              </>
            ), discover)}
            <div className="controls">
              {!discover && <>               {card.kind === "trade" && card.data.action === "buy" && (
                <button className="primary-action" onClick={right}>Preview copy</button>
              )}
              {card.kind === "position" && (
                <button className="primary-action" onClick={right}>Preview paper copy</button>
              )}
              <button onClick={advance}>Skip</button>
              <button onClick={() => inspect(card)}>Details</button>
 </>}
              {card.kind === "trade" && (
                <button
                  onClick={() => {
                    setMessage(pref.savedTrades.includes(card.data.id) ? "Listenden çıkarıldı." : "Kayıtlı listene eklendi.");
                    localStorage.setItem(
                      tradeCache(card.data.id),
                      JSON.stringify(card.data),
                    );
                    pref.update({
                      savedTrades: toggle(pref.savedTrades, card.data.id),
                    });
                  }}
                >
                  {pref.savedTrades.includes(card.data.id) ? "★ Kaydedildi" : "☆ Kaydet"}
                </button>
              )}
              {(card.kind === "prediction" || card.kind === "perp") && <button aria-pressed={pref.watchlist.includes(card.data.id)} onClick={() => {
                const saved = pref.watchlist.includes(card.data.id);
                pref.update({watchlist: toggle(pref.watchlist, card.data.id)});
                setMessage(saved ? "Listenden çıkarıldı." : "Kayıtlı listene eklendi.");
              }}>{pref.watchlist.includes(card.data.id) ? "★ Kaydedildi" : "☆ Kaydet"}</button>}
            </div>
            <details className="swipe-evidence"><summary>Kaynak ve analiz</summary>{recommendation?.reasons.length ? <div className="ranking-note"><strong>Why this appears</strong><p>{recommendation.reasons.join(" ")}</p></div> : null}

            {researchMarket && <Intel e={marketEvidence(researchMarket)} />}
            </details></Swipe>
        )}
      </AnimatePresence></div>
      {!card && (
        <div className="empty-state" role={loadingCards ? "status" : undefined}>
          {loadingCards ? <><strong>Piyasa kaynakları okunuyor</strong><p>Piyasalar ve takip edilen cüzdanlar yükleniyor.</p><div className="loading-line" aria-hidden="true" /></> : passed.length ? <><strong>Bu kartları tamamladın</strong><p>Kartları tekrar inceleyebilirsin.</p><button onClick={() => setPassed([])}>Kartlara dön</button></> : <><strong>Bu filtrede doğrulanmış kayıt bulunamadı</strong><p>Yeni bir gözlem için daha sonra dön veya başka bir filtre seç.</p><button onClick={() => { setFilter("All"); setDetail(null); setCopy(null); setPerpCopy(null); setPassed([]); }}>Tüm kartları göster</button></>}
        </div>
      )}
      </>}{(detail || copy || perpCopy) && <div id="preview-start" />}{detail && (
        <section className="panel">
          <h2>Önizleme</h2>
          {detail.kind === "trade" || detail.kind === "position" ? (
            <>
              <p>
                {detail.data.wallet} · {title(detail.data.market)}
              </p>
              {selectedProfile && (
                <Profile
                  p={selectedProfile}
                  follow={() => follow(selected)}
                  following={pref.following.includes(selected)}
                  inspect={openCopy}
                />
              )}
              {detail.kind === "position" && (
                <p>
                  Copy preview · {detail.data.direction}. Executable price,
                  leverage and transaction execution unavailable.
                </p>
              )}
            </>
          ) : (
            <p>
              {detail.data.title} · {detail.data.id}{" "}
              {detail.kind === "prediction" ? (
                <a href={"/markets?market=" + detail.data.id}>Piyasayı aç</a>
              ) : (
                <>
                  {" "}
                  · Oracle snapshot {detail.data.oraclePrice} ·{" "}
                  {detail.data.status}
                </>
              )}
            </p>
          )}
          <button onClick={() => setDetail(null)}>Kartlara dön</button>
        </section>
      )}
      {copy && (
        <section className="panel">
          <h2>Kopyalama önizlemesi</h2>
          <Activity e={copy} />
          {pref.mode === "devnet" && (
            <label>
              Copy execution mode
              <select
                value={copyMode}
                onChange={(e) => setCopyMode(e.target.value as typeof copyMode)}
              >
                <option value="devnet">Solana devnet</option>
                <option value="paper">Paper</option>
              </select>
            </label>
          )}
          {pref.mode === "paper" || copyMode === "paper" ? (
            <PaperTicket
              key={copy.id}
              type="prediction"
              market={copy.market}
              copy={{
                wallet: copy.wallet,
                sourceId: copy.signature,
                entry: copy.entry,
                direction: copy.outcome,
              }}
            />
          ) : (
            <>
              <label>
                Your independent input (mUSDC)
                <input
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>
              {amount && (
                <Trading
                  key={copy.id + amount}
                  market={copy.market}
                  outcome={copy.outcome}
                  amount={amount}
                  source={copy}
                />
              )}
            </>
          )}
          <button onClick={() => setCopy(null)}>Kartlara dön</button>
        </section>
      )}
      {perpCopy && (
        <section className="panel">
          <PaperTicket
            key={perpCopy.id}
            type="perpetual"
            market={perpCopy.market}
            copy={{
              wallet: perpCopy.wallet,
              sourceId: perpCopy.id,
              entry: perpCopy.entry,
              direction: perpCopy.direction,
            }}
          />
          <button onClick={() => setPerpCopy(null)}>Kartlara dön</button>
        </section>
      )}
      {((!discover && socialTab === "Bildirimler") || (discover && notifications.length > 0)) && <section className="notification-section">
        <span className="eyebrow">NOTIFICATIONS</span>
        {notifications.length ? notifications.map((n) => <p key={n.id}>{n.text}</p>) : <p>No new notifications.</p>}
      </section>}
    </>
  );
}

function useNotifications(
  profiles: TraderProfile[],
  following: string[],
  wallet: string,
  enabled: boolean,
  saved: string[],
) {
  const snapshot = JSON.stringify(
    profiles
      .filter((p) => following.includes(p.wallet))
      .map((p) => ({ wallet: p.wallet, ids: p.activity.map((e) => e.id) })),
  );
  const resolution = useQuery({
    queryKey: ["saved-resolution", saved],
    enabled: enabled && saved.length > 0,
    refetchInterval: sleepTime,
    queryFn: () =>
      getJson<{ resolved: string[] }>(
        "/api/resolutions?markets=" + saved.slice(0, 20).join(","),
      ),
  });
  const resolved = (resolution.data?.resolved ?? []).join(",");
  const [items, setItems] = useState<Notification[]>([]);
  useEffect(() => {
    if (!enabled) return;
    function refresh() {
      const store = "veyra:notifications:" + wallet;
      const history: Notification[] = JSON.parse(
        localStorage.getItem(store) || "[]",
      );
      const merged = new Map(history.map((n) => [n.id, n]));
      function add(id: string, text: string) {
        merged.set(id, { id, text });
      }
      for (const p of JSON.parse(snapshot) as {
        wallet: string;
        ids: string[];
      }[]) {
        const k = store + ":seen:" + p.wallet;
        const previous: string[] | null = JSON.parse(
          localStorage.getItem(k) || "null",
        );
        for (const id of p.ids)
          if (previous && !previous.includes(id))
            add(
              id,
              "New confirmed activity from " +
                short(p.wallet) +
                " · " +
                id.slice(0, 10),
            );
        localStorage.setItem(
          k,
          JSON.stringify(
            [...new Set([...p.ids, ...(previous ?? [])])].slice(0, 40),
          ),
        );
      }
      for (const id of resolved.split(",").filter(Boolean))
        add("resolve:" + id, "Saved market resolved · " + id);
      if (wallet)
        for (const r of receipts(wallet).filter((r) => r.copy))
          add(
            r.signature + ":" + r.state,
            "Copy " + r.state + " · " + r.intent.outcome + " · " + r.signature,
          );
      const next = [...merged.values()].slice(-30);
      localStorage.setItem(store, JSON.stringify(next));
      setItems(next.reverse());
    }
    const timer = setTimeout(refresh, 0);
    const interval = setInterval(refresh, 5000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [snapshot, wallet, enabled, resolved]);
  return items;
}




