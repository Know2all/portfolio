import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
const space = Space_Grotesk({ subsets: ["latin"], variable: "--font-space", weight: ["500", "600", "700"] });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", weight: ["400", "500", "600"] });
export const metadata: Metadata = {
  title: "Anwar Mydheen K. — Creative Developer",
  description: "Full-stack engineer and AI product developer creating intelligent digital systems.",
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
  },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${space.variable} ${inter.variable}`}><body>{children}</body></html>;
}
