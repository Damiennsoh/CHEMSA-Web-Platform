import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { PwaSetup } from "@/components/PwaSetup";
import ToastHost from "@/components/ui/ToastHost";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "CHEMUSA | University of Liberia",
  description: "Your CHEMUSA student community, events, announcements, and resources.",
  applicationName: "CHEMUSA Student Portal",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "CHEMUSA" },
  icons: { icon: "/icons/CHEMUSA-LOGO.jpg", apple: "/icons/CHEMUSA-LOGO.jpg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#075c4d",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <PwaSetup />
        <ToastHost />
        {children}
      </body>
    </html>
  );
}
