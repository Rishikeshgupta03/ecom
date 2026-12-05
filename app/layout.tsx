import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";

const appUrl = (
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
).replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "STEPX - Premium Men's Shoes Online in India",
    template: "%s | STEPX",
  },
  description:
    "Shop premium men's casual, formal and outdoor shoes at STEPX. Free shipping above ₹500, 7-day size exchange and cash on delivery across India.",
  keywords:
    "men shoes, casual shoes, formal shoes, sneakers for men, footwear India, STEPX",
  authors: [{ name: "STEPX" }],
  creator: "STEPX",
  publisher: "STEPX",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: appUrl,
    title: "STEPX - Premium Men's Shoes Online in India",
    description:
      "Premium men's shoes with free shipping above ₹500, 7-day size exchange and COD across India.",
    siteName: "STEPX",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
