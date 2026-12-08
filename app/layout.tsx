import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import { Navigation } from "@/components/navigation";
import "./globals.css";
import "./paper-theme.css";

export const metadata: Metadata = {
  title: { default: "Veyra", template: "%s · Veyra" },
  description: "Social trading and market discovery on Solana.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
};

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <Navigation>{children}</Navigation>
          <script
            dangerouslySetInnerHTML={{
              __html: `if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}))}`,
            }}
          />
        </Providers>
      </body>
    </html>
  );
}

