import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const displayFont = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const bodyFont = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "PayTrack INR",
  description:
    "Turn a Stellar payment into a sharable receipt with INR and IST context.",
  icons: {
    icon: "/icon.svg",
  },
  openGraph: {
    title: "PayTrack INR — Stellar receipt builder",
    description:
      "Paste a Stellar transaction hash to get a shareable receipt with INR estimate and IST timestamp. Testnet & mainnet, no login.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "PayTrack INR — Stellar receipt builder",
    description:
      "Paste a Stellar transaction hash to get a shareable receipt with INR estimate and IST timestamp.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${displayFont.variable} ${bodyFont.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        {/* Set theme before paint (stored choice > OS preference) to avoid FOUC. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('paytrack.theme');if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}",
          }}
        />
        {children}
      </body>
    </html>
  );
}
