import type { Metadata } from "next";
import { DM_Serif_Display, Inter } from "next/font/google";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

// Inter is variable (covers 400–700). DM Serif Display is static: 400, upright and italic.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const dmSerif = DM_Serif_Display({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-dm-serif",
});

export const metadata: Metadata = {
  title: "Closet",
  description: "Your wardrobe, styled for you.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${dmSerif.variable}`}>
      {/* StoreProvider is here, not in (app)/layout, so a sign-in link that lands on the
          landing page (Supabase's fallback) still signs the user in. */}
      <body className="min-h-screen">
        <div className="plaidband h-2.5" aria-hidden="true" />
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
