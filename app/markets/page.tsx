import { VelocityPaperMarkets } from "@/components/paper";
import { MarketInspector } from "@/components/market-inspector";
export const metadata = { title: "Markets" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ market?: string }>;
}) {
  const { market } = await searchParams;
  return (
    <>
      <h1>Piyasalar</h1>
      
      <MarketInspector key={market} initialMarket={market} />
      <VelocityPaperMarkets />
    </>
  );
}

