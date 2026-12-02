import type { Metadata, Viewport } from "next";
import { Barlow_Semi_Condensed } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import NavBar from "@/components/NavBar";

const barlow = Barlow_Semi_Condensed({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-barlow",
});

export const metadata: Metadata = {
  title: "Breakroom Inventory",
  description: "Track breakroom supplies across locations, with par levels and order costs.",
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.ico",
    apple: "/coffee-cup.png",
    shortcut: "/coffee-cup.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#14110e",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: "#bfa28c",
          colorBackground: "#1e1915",
          colorForeground: "#f3e4c9",
          colorMutedForeground: "#bfa28c",
          colorInput: "#110e0b",
          colorInputForeground: "#f3e4c9",
          colorPrimaryForeground: "#1a1410",
          colorNeutral: "#f3e4c9",
          colorDanger: "#e0907d",
          colorSuccess: "#babf94",
          fontFamily: "var(--font-barlow), sans-serif",
          borderRadius: "8px",
        },
      }}
    >
      <html lang="en" className={barlow.variable}>
        <body>
          <NavBar />
          <main>{children}</main>
        </body>
      </html>
    </ClerkProvider>
  );
}
