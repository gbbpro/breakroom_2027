import type { Metadata } from "next";
import "./globals.css";
import NavBar from "@/components/NavBar";

export const metadata: Metadata = {
  title: "Vantor BreakroomINV",
  description: "Breakroom Inventory Management System",
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.ico",
    apple: "/coffee-cup.png",
    shortcut: "/coffee-cup.png",
    other: {
      rel: "android-chrome",
      url: "/coffee-cup.png",
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <NavBar />
        <main style={{ minHeight: "100vh", paddingTop: "64px" }}>
          {children}
        </main>
      </body>
    </html>
  );
}
