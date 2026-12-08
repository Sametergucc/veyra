import { DemoAccount } from "@/components/demo-experience";
import { SocialScreen } from "@/components/social";
import { PublicKey } from "@solana/web3.js";
export const metadata = { title: "Social" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ wallet?: string }>;
}) {
  const { wallet } = await searchParams;
  let address = "";
  try {
    if (wallet) address = new PublicKey(wallet).toBase58();
  } catch {}
  return (
    <>
      <h1>Social</h1>
      <DemoAccount /><SocialScreen key={address} initialWallet={address} />
    </>
  );
}


