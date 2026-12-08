import { SocialScreen } from "@/components/social";
export const metadata = { title: "Discover" };
export default function Page() {
  return (
    <>
      <h1>Keşfet</h1>
      <p className="page-intro">Kartı sola kaydırıp geç, sağa kaydırıp incele.</p>
      <SocialScreen discover />
    </>
  );
}

