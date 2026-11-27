import type { Metadata, Viewport } from "next";
import { Inter, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const serif = Source_Serif_4({ variable: "--font-source-serif", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Reader",
  description: "Listen to anything you read.",
  appleWebApp: { capable: true, title: "Reader", statusBarStyle: "default" },
};

// No viewport-fit=cover: on Android that makes the page draw under the status bar, where buttons can't be tapped.
// Without it, Capacitor keeps the app between the status bar and the navigation bar.
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${serif.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
