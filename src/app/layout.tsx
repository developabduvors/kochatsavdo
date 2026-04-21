import type { Metadata, Viewport } from "next";
import { Inter, Montserrat, Outfit } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import InstallButton from "@/components/InstallButton";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });
const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat" });

export const metadata: Metadata = {
  title: "Smart Nursery | Ko'chatBozor",
  description: "O'zbekistondagi ilk raqamli ko'chat bozori va aqlli parvarishlash tizimi.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Ko'chatBozor",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#16a34a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uz" className="scroll-smooth">
      <head>
        <link rel="apple-touch-icon" href="/icons/icon.svg" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body className={`${inter.variable} ${outfit.variable} ${montserrat.variable} font-inter antialiased bg-background text-secondary overflow-x-hidden`}>
        <Toaster position="top-right" richColors expand={true} closeButton />
        <Navbar />

        <main className="min-h-[calc(100vh-200px)] animate-in fade-in duration-700">
          {children}
        </main>

        <Footer />
        <InstallButton />
      </body>
    </html>
  );
}
