import { SocialScreen } from "@/components/social";
export const metadata = { title: "Discover" };
export default function Page() {
  return (
    <>
      <h1>Discover</h1>
      <p className="page-intro">Swipe left to skip or right to inspect.</p>
      <SocialScreen discover />
    </>
  );
}

